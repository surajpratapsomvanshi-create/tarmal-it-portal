/* =====================================================
   WEB APP API (Tickets + App Users)
   Paste this entire file into Apps Script, replacing all code.

   DRIVE SETUP (required once for screenshot uploads):
   1. In Apps Script: Project Settings -> enable "Show appsscript.json"
   2. Paste appsscript.json from this project (includes Drive scope)
   3. Run function "setupDriveAccess" from the editor -> Authorize -> Allow
   4. Deploy -> New deployment -> Web app

   RECURRING TASKS:
   - Saving a recurring ticket installs the hourly trigger and immediately creates any due copies.
   - Or run setupRecurringTicketsTrigger / setupDriveAccess once, or use
     Spreadsheet menu: Tarmal IT -> Setup recurring tasks trigger.
   - Handler: processRecurringTickets (also runnable manually from the menu).
   - MUST redeploy the web app after pasting this file or recurrence will not run.

   EXTERNAL SIGN-IN:
   - verifyExternalLogin checks a Google or Microsoft ID token, then reads UserMaster.
   - It does not insert, update, or delete anything.
   - Paste the real client IDs into EXTERNAL_LOGIN_GOOGLE_CLIENT_ID and
     EXTERNAL_LOGIN_MICROSOFT_CLIENT_ID (same values as auth.js). For a
     single-tenant Entra app also paste the Directory (tenant) ID into
     EXTERNAL_LOGIN_MICROSOFT_TENANT_ID (same as Auth.MICROSOFT_TENANT_ID), then
     Deploy -> Manage deployments -> Edit -> New version.
   - resource=users also returns the UserMaster rows so password
     login can require a UserMaster match.
   - Admin syncUserMaster writes User / Manager / Email on UserMaster without
     clearing other columns such as Report. Redeploy after pasting this file.
===================================================== */

const TASKS_SHEET = "Tasks";
const USERS_SHEET = "AppUsers";
const ASSETS_SHEET = "ITAssets";
const DELETED_ASSETS_SHEET = "ITAssetsDeleted";
const DELETED_ASSET_HEADERS = ["Id", "Asset Code", "Deleted At"];
const CONSUMABLES_SHEET = "ITConsumables";
const DOCUMENTS_SHEET = "Documents";
const PROCUREMENT_SHEET = "Procurement";
const USER_MASTER_SHEET = "UserMaster";

// Same OAuth client IDs as Auth.GOOGLE_CLIENT_ID / Auth.MICROSOFT_CLIENT_ID in auth.js.
// Leave blank until the Google Cloud and Azure app registrations exist.
// Google authorized JavaScript origin: https://surajpratapsomvanshi-create.github.io
// Microsoft SPA redirect URI: https://surajpratapsomvanshi-create.github.io/tarmal-it-portal/login.html
const EXTERNAL_LOGIN_GOOGLE_CLIENT_ID = "";
const EXTERNAL_LOGIN_MICROSOFT_CLIENT_ID = "67b1d187-9adf-43a4-b98d-a80acaeba55c";
// Directory (tenant) ID GUID for a single-tenant Entra app. Blank = accept any tenant.
// Tarmal Wire Products Limited.
const EXTERNAL_LOGIN_MICROSOFT_TENANT_ID = "f495e0ee-7478-4c10-87ac-9281b4b96f4f";

const USER_HEADERS = [
  "Id", "Name", "Username", "Email", "Password", "Active",
  "Dashboard", "Create Tickets", "Edit Tickets", "Export Data", "Sync Sheet", "Manage Users",
  "View Assets", "Manage Assets", "View Documents", "Manage Documents", "Delete Documents",
  "View Consumables", "Manage Consumables", "Edit Consumable History"
];

const DOCUMENT_HEADERS = [
  "Id",
  "Title",
  "Category",
  "Description",
  "File Name",
  "MIME Type",
  "Drive File Id",
  "Drive URL",
  "Owner User Id",
  "Owner Name",
  "Visibility",
  "Shared With",
  "Uploaded At"
];

const PROCUREMENT_HEADERS = [
  "Id",
  "Material",
  "Quantity",
  "Unit",
  "Requested By",
  "Status",
  "Needed By",
  "Remarks",
  "Quotes JSON",
  "Updated At"
];

const ASSET_HEADERS = [
  "Id",
  "Employee ID",
  "Employee Name",
  "Asset Type",
  "Device Model",
  "Serial / IMEI",
  "Phone Number",
  "Service Provider",
  "Airtime Balance",
  "No of Days",
  "Desktop Specs",
  "Status",
  "Notes",
  "Asset ID",
  "Department",
  "Purchase Date",
  "Warranty / Expiry",
  "Vendor",
  "License Seats",
  "License Key Last4",
  "History JSON",
  "Handovers JSON",
  "Declaration Generated At",
  "Declaration Signed File Name",
  "Declaration Signed Drive File Id",
  "Declaration Signed Drive URL",
  "Declaration Signed Uploaded At"
];

const CONSUMABLE_HEADERS = [
  "Id",
  "Item ID",
  "Name",
  "Category",
  "Unit",
  "Reorder Level",
  "Current Stock",
  "Vendor",
  "Notes",
  "Movements JSON",
  "Opening Stock"
];

const COLUMN_ALIASES = {
  task: ["task"],
  priority: ["priority"],
  owner: ["owner"],
  raisedBy: ["raised by", "raisedby", "requester"],
  status: ["status"],
  type: ["type"],
  startDate: ["start date", "start", "startdate"],
  endDate: ["end date", "end", "enddate"],
  milestone: ["milestone", "milestone date", "mile stone"],
  notes: ["notes", "remarks", "remark", "comment", "comments"],
  bhanuList: ["bhanu list", "bhanulist"],
  parentSheetRow: ["parent sheet row", "parent row", "parent task row", "parent task"],
  ticketId: ["ticket id", "ticketid", "ticket uuid"],
  recurrence: ["recurrence", "recurring", "repeat"],
  recurrenceNext: ["recurrence next", "recurrencenext", "next recurrence", "recurrence due"],
  recurrenceParentId: ["recurrence parent id", "recurrenceparentid", "recurrence template id", "recurring parent id"],
  outsideHours: ["outside hours", "outside office hours", "outsidehours", "after hours"],
  company: ["company"],
  assignees: ["assignees", "assignee", "assigned to", "assignedto"]
};

const COMPANY_HEADER_ = "Company";
const ASSIGNEES_HEADER_ = "Assignees";
const TICKET_COMPANIES_ = ["TWP", "FIL", "FAL", "BDL", "TMM"];
const JUNIOR_COMPLETE_ERROR_ = "Junior assignees can update progress only. A senior assignee must mark this task Completed.";

const SOFT_DELETED_STATUS_ = "Deleted";
const TICKET_ID_HEADER_ = "Ticket ID";
const RECURRENCE_HEADER_ = "Recurrence";
const RECURRENCE_NEXT_HEADER_ = "Recurrence Next";
const RECURRENCE_PARENT_ID_HEADER_ = "Recurrence Parent Id";
const OUTSIDE_HOURS_HEADER_ = "Outside Hours";
const RECURRING_TICKETS_HANDLER_ = "processRecurringTickets";
const MILESTONE_ROLLOVER_HANDLER_ = "processOpenMilestoneRollover";
const RECURRING_CATCH_UP_PER_TEMPLATE_ = 5;

const ATTACHMENTS_FOLDER_NAME = "Tarmal Ticket Screenshots";
const ATTACHMENTS_FOLDER_ID_KEY = "ATTACHMENTS_FOLDER_ID";
const DOCUMENTS_FOLDER_NAME = "Tarmal IT Documents";
const DOCUMENTS_FOLDER_ID_KEY = "DOCUMENTS_FOLDER_ID";
const PROCUREMENT_FOLDER_NAME = "Tarmal Procurement Quotes";
const PROCUREMENT_FOLDER_ID_KEY = "PROCUREMENT_FOLDER_ID";
const ASSET_DECLARATIONS_FOLDER_NAME = "Tarmal Asset Declarations";
const ASSET_DECLARATIONS_FOLDER_ID_KEY = "ASSET_DECLARATIONS_FOLDER_ID";

// Post-save audit / Projects sync / pending email scans are deferred so doPost
// can return as soon as ticket rows are written.
const DEFERRED_POST_SAVE_PROP_ = "deferredPostSaveQueue";
const DEFERRED_POST_SAVE_HANDLER_ = "processDeferredPostSaveWork";
const DEFERRED_POST_SAVE_DELAY_MS_ = 30000;
// Skip getProjectTriggers() on the save hot path — listing triggers is slow and can
// push doPost past Google's HTTP deadline (HTML error page after a successful write).
const DEFERRED_POST_SAVE_TRIGGER_CACHE_KEY_ = "deferredPostSaveTriggerPending";
const DEFERRED_POST_SAVE_TRIGGER_CACHE_TTL_SEC_ = 50;
// Deferred work must NEVER take LockService.getScriptLock() — that lock serializes
// user saves. Use a CacheService lease with TTL so a crashed run cannot block forever.
const DEFERRED_POST_SAVE_LEASE_KEY_ = "deferredPostSaveLease";
const DEFERRED_POST_SAVE_LEASE_TTL_SEC_ = 180;
// Fail-fast write lock: client retries quietly. ScriptLock also auto-expires ~30s.
const WRITE_LOCK_WAIT_MS_ = 8000;
// Short-lived caches cut repeated sheet reads within / across nearby GET/POST runs.
const TASK_AUDIT_CACHE_KEY_ = "taskAuditMapV1";
const TASK_AUDIT_CACHE_TTL_SEC_ = 90;
const USERS_CACHE_KEY_ = "usersJsonV2";
const HIERARCHY_CACHE_KEY_ = "hierarchyJsonV1";
const META_CACHE_TTL_SEC_ = 120;
// Per-execution Tasks header cache (Apps Script keeps globals for one invocation).
var tasksHeaderCache_ = null;

function sanitizeAttachmentName_(value) {
  return String(value || "")
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 40) || "ticket";
}

function getOrCreateAttachmentsFolder_() {
  const props = PropertiesService.getScriptProperties();
  const savedFolderId = props.getProperty(ATTACHMENTS_FOLDER_ID_KEY);

  if (savedFolderId) {
    try {
      return DriveApp.getFolderById(savedFolderId);
    } catch (error) {
      Logger.log(error);
    }
  }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const spreadsheetFile = DriveApp.getFileById(spreadsheet.getId());
  const parents = spreadsheetFile.getParents();
  const parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const existingFolders = parentFolder.getFoldersByName(ATTACHMENTS_FOLDER_NAME);
  const folderExists = existingFolders.hasNext();
  const folder = folderExists
    ? existingFolders.next()
    : parentFolder.createFolder(ATTACHMENTS_FOLDER_NAME);

  if (!folderExists) {
    folder.createFile(
      "README - Ticket Screenshots.txt",
      [
        "Tarmal Task Ticketing stores pasted ticket screenshots in this folder.",
        "Spreadsheet: " + spreadsheet.getName(),
        "Created: " + new Date().toString()
      ].join("\n"),
      MimeType.PLAIN_TEXT
    );
  }

  props.setProperty(ATTACHMENTS_FOLDER_ID_KEY, folder.getId());
  return folder;
}

function getOrCreateDocumentsFolder_() {
  const props = PropertiesService.getScriptProperties();
  const savedFolderId = props.getProperty(DOCUMENTS_FOLDER_ID_KEY);

  if (savedFolderId) {
    try {
      return DriveApp.getFolderById(savedFolderId);
    } catch (error) {
      Logger.log(error);
    }
  }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const spreadsheetFile = DriveApp.getFileById(spreadsheet.getId());
  const parents = spreadsheetFile.getParents();
  const parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const existingFolders = parentFolder.getFoldersByName(DOCUMENTS_FOLDER_NAME);
  const folderExists = existingFolders.hasNext();
  const folder = folderExists
    ? existingFolders.next()
    : parentFolder.createFolder(DOCUMENTS_FOLDER_NAME);

  if (!folderExists) {
    folder.createFile(
      "README - IT Documents.txt",
      [
        "Tarmal IT Portal stores uploaded IT documents in this folder.",
        "Spreadsheet: " + spreadsheet.getName(),
        "Created: " + new Date().toString()
      ].join("\n"),
      MimeType.PLAIN_TEXT
    );
  }

  props.setProperty(DOCUMENTS_FOLDER_ID_KEY, folder.getId());
  return folder;
}

function getOrCreateProcurementFolder_() {
  const props = PropertiesService.getScriptProperties();
  const savedFolderId = props.getProperty(PROCUREMENT_FOLDER_ID_KEY);

  if (savedFolderId) {
    try {
      return DriveApp.getFolderById(savedFolderId);
    } catch (error) {
      Logger.log(error);
    }
  }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const spreadsheetFile = DriveApp.getFileById(spreadsheet.getId());
  const parents = spreadsheetFile.getParents();
  const parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const existingFolders = parentFolder.getFoldersByName(PROCUREMENT_FOLDER_NAME);
  const folderExists = existingFolders.hasNext();
  const folder = folderExists
    ? existingFolders.next()
    : parentFolder.createFolder(PROCUREMENT_FOLDER_NAME);

  if (!folderExists) {
    folder.createFile(
      "README - Procurement Quotes.txt",
      [
        "Tarmal IT Portal stores procurement quotation PDFs and images in this folder.",
        "Spreadsheet: " + spreadsheet.getName(),
        "Created: " + new Date().toString()
      ].join("\n"),
      MimeType.PLAIN_TEXT
    );
  }

  props.setProperty(PROCUREMENT_FOLDER_ID_KEY, folder.getId());
  return folder;
}

function getOrCreateAssetDeclarationsFolder_() {
  const props = PropertiesService.getScriptProperties();
  const savedFolderId = props.getProperty(ASSET_DECLARATIONS_FOLDER_ID_KEY);

  if (savedFolderId) {
    try {
      return DriveApp.getFolderById(savedFolderId);
    } catch (error) {
      Logger.log(error);
    }
  }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const spreadsheetFile = DriveApp.getFileById(spreadsheet.getId());
  const parents = spreadsheetFile.getParents();
  const parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const existingFolders = parentFolder.getFoldersByName(ASSET_DECLARATIONS_FOLDER_NAME);
  const folderExists = existingFolders.hasNext();
  const folder = folderExists
    ? existingFolders.next()
    : parentFolder.createFolder(ASSET_DECLARATIONS_FOLDER_NAME);

  if (!folderExists) {
    folder.createFile(
      "README - Asset Declarations.txt",
      [
        "Tarmal IT Portal stores signed asset Declaration Cum Undertaking scans in this folder.",
        "Spreadsheet: " + spreadsheet.getName(),
        "Created: " + new Date().toString()
      ].join("\n"),
      MimeType.PLAIN_TEXT
    );
  }

  props.setProperty(ASSET_DECLARATIONS_FOLDER_ID_KEY, folder.getId());
  return folder;
}

function extensionFromMime_(mimeType, fileName) {
  const mime = String(mimeType || "").toLowerCase();
  const name = String(fileName || "").toLowerCase();
  const extFromName = name.includes(".") ? name.split(".").pop() : "";
  if (extFromName) return extFromName;

  if (mime.indexOf("pdf") >= 0) return "pdf";
  if (mime.indexOf("png") >= 0) return "png";
  if (mime.indexOf("jpeg") >= 0 || mime.indexOf("jpg") >= 0) return "jpg";
  if (mime.indexOf("word") >= 0) return "docx";
  if (mime.indexOf("excel") >= 0 || mime.indexOf("spreadsheet") >= 0) return "xlsx";
  if (mime.indexOf("powerpoint") >= 0 || mime.indexOf("presentation") >= 0) return "pptx";
  if (mime.indexOf("plain") >= 0) return "txt";
  if (mime.indexOf("csv") >= 0) return "csv";
  return "bin";
}

function saveDocumentFile_(data) {
  const dataUrl = String(data.dataUrl || "");
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) {
    throw new Error("Invalid file data.");
  }

  const mimeType = match[1];
  const bytes = Utilities.base64Decode(match[2]);
  const folder = getOrCreateDocumentsFolder_();
  const safeTitle = sanitizeAttachmentName_(data.title || data.fileName || "document");
  const extension = extensionFromMime_(mimeType, data.fileName);
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const fileName = `${safeTitle}_${stamp}.${extension}`;
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, fileName));

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (shareError) {
    Logger.log(shareError);
  }

  return {
    driveFileId: file.getId(),
    driveUrl: file.getUrl(),
    fileName: file.getName(),
    mimeType: mimeType
  };
}

function saveProcurementFile_(data) {
  const dataUrl = String(data.dataUrl || "");
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) {
    throw new Error("Invalid quotation file data.");
  }

  const mimeType = match[1];
  const bytes = Utilities.base64Decode(match[2]);
  const folder = getOrCreateProcurementFolder_();
  const safeTitle = sanitizeAttachmentName_(data.title || data.fileName || "quote");
  const extension = extensionFromMime_(mimeType, data.fileName);
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const fileName = `${safeTitle}_${stamp}.${extension}`;
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, fileName));

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (shareError) {
    Logger.log(shareError);
  }

  return {
    driveFileId: file.getId(),
    driveUrl: file.getUrl(),
    fileName: file.getName(),
    mimeType: mimeType
  };
}

function saveAssetDeclarationFile_(data) {
  const dataUrl = String(data.dataUrl || "");
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) {
    throw new Error("Invalid signed declaration file data.");
  }

  const mimeType = match[1];
  const bytes = Utilities.base64Decode(match[2]);
  const folder = getOrCreateAssetDeclarationsFolder_();
  const assetCode = sanitizeAttachmentName_(data.assetCode || data.assetId || "asset");
  const safeTitle = sanitizeAttachmentName_(data.title || data.fileName || ("Signed-Declaration-" + assetCode));
  const extension = extensionFromMime_(mimeType, data.fileName);
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const fileName = `${safeTitle}_${stamp}.${extension}`;
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, fileName));

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (shareError) {
    Logger.log(shareError);
  }

  return {
    driveFileId: file.getId(),
    driveUrl: file.getUrl(),
    fileName: file.getName(),
    mimeType: mimeType
  };
}

function countFolderFiles_(folder) {
  let count = 0;
  const files = folder.getFiles();
  while (files.hasNext()) {
    files.next();
    count += 1;
  }
  return count;
}

function getAttachmentsFolderInfo_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const folder = getOrCreateAttachmentsFolder_();
  let parentName = "My Drive";

  try {
    const parents = folder.getParents();
    if (parents.hasNext()) {
      parentName = parents.next().getName();
    }
  } catch (error) {
    Logger.log(error);
  }

  return {
    id: folder.getId(),
    name: folder.getName(),
    url: "https://drive.google.com/drive/folders/" + folder.getId(),
    parentName: parentName,
    spreadsheetName: spreadsheet.getName(),
    fileCount: countFolderFiles_(folder)
  };
}

function extractScreenshotLinksFromNotes_(text) {
  const urls = [];
  const pattern = /Screenshot\s+\d+\s*:\s*(https?:\/\/\S+)/gi;
  let match = pattern.exec(String(text || ""));
  while (match) {
    urls.push(match[1]);
    match = pattern.exec(String(text || ""));
  }
  return urls;
}

function stripScreenshotMetadata_(text) {
  return String(text || "")
    .replace(/Screenshot\s+\d+\s*:\s*https?:\/\/\S+/gi, "")
    .replace(/\[\d+ screenshots? attached\]/gi, "")
    .replace(/\[Screenshot attached\]/gi, "")
    .trim();
}

function extractDriveFileIdFromUrl_(url) {
  const value = String(url || "");
  const filePathMatch = value.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch) return filePathMatch[1];
  const idParamMatch = value.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch && value.indexOf("drive.google.com") >= 0) return idParamMatch[1];
  return "";
}

function dedupeScreenshotUrls_(urls) {
  const seen = {};
  const unique = [];
  (urls || []).forEach((url) => {
    const value = String(url || "").trim();
    if (!value) return;
    const key = extractDriveFileIdFromUrl_(value) || value;
    if (seen[key]) return;
    seen[key] = true;
    unique.push(value);
  });
  return unique;
}

function mergeScreenshotNotes_(existingNotes, incomingNotes) {
  const existingLinks = extractScreenshotLinksFromNotes_(existingNotes);
  const incomingLinks = extractScreenshotLinksFromNotes_(incomingNotes);
  const incomingBase = stripScreenshotMetadata_(incomingNotes);
  const existingBase = stripScreenshotMetadata_(existingNotes);
  // Prefer non-empty incoming remark text (includes durable ~~strike~~ markers).
  // Fall back to existing only for attachment-only / empty uploads so those cannot
  // wipe sheet notes. Do not use a length heuristic — shortening (unstrike/delete) is valid.
  var baseText = incomingBase || existingBase;
  const allLinks = dedupeScreenshotUrls_(existingLinks.concat(incomingLinks));
  const linkLines = allLinks.map(function(url, index) {
    return "Screenshot " + (index + 1) + ": " + url;
  });
  return [baseText].concat(linkLines).filter(Boolean).join("\n");
}

function mergeNotesWithNewDriveLinks_(baseText, existingNotes, newLinks) {
  const existingLinks = extractScreenshotLinksFromNotes_(existingNotes);
  const allLinks = dedupeScreenshotUrls_(existingLinks.concat(newLinks || []));
  const text = stripScreenshotMetadata_(baseText) || stripScreenshotMetadata_(existingNotes);
  if (!allLinks.length) return text;
  const linkLines = allLinks.map(function(url, index) {
    return "Screenshot " + (index + 1) + ": " + url;
  });
  return [text].concat(linkLines).filter(Boolean).join("\n");
}

function saveTicketAttachments_(data) {
  const attachments = data.attachments || [];
  if (!attachments.length) return [];

  const folder = getOrCreateAttachmentsFolder_();
  const taskLabel = sanitizeAttachmentName_(data.Task);
  const ownerLabel = sanitizeAttachmentName_(data.Owner);
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const links = [];

  attachments.forEach((attachment, index) => {
    const match = String(attachment.dataUrl || "").match(/^data:(image\/[\w.+-]+);base64,(.+)$/i);
    if (!match) return;

    const mimeType = match[1];
    const bytes = Utilities.base64Decode(match[2]);
    const extension = mimeType.indexOf("png") >= 0 ? "png" : "jpg";
    const fileName = `${stamp}_${ownerLabel}_${taskLabel}_${index + 1}.${extension}`;
    const file = folder.createFile(Utilities.newBlob(bytes, mimeType, fileName));

    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareError) {
      Logger.log(shareError);
    }

    links.push(file.getUrl());
  });

  return links;
}

function enrichTicketNotesWithDriveAttachments_(data) {
  const next = Object.assign({}, data);
  delete next.attachments;

  try {
    const links = saveTicketAttachments_(data);
    const sourceNotes = String(next.Notes || next.Remarks || "").trim();
    const baseText = stripScreenshotMetadata_(sourceNotes);
    const existingLinks = extractScreenshotLinksFromNotes_(sourceNotes);
    const allLinks = dedupeScreenshotUrls_(existingLinks.concat(links));
    if (!allLinks.length) return next;

    const linkLines = allLinks.map(function(url, index) {
      return "Screenshot " + (index + 1) + ": " + url;
    });
    const mergedNotes = [baseText].concat(linkLines).filter(Boolean).join("\n");

    next.Notes = mergedNotes;
    next.Remarks = mergedNotes;
    return next;
  } catch (error) {
    Logger.log(error);
    throw new Error("Could not save screenshots to Google Drive. Redeploy Apps Script and allow Drive access. " + error.message);
  }
}

function doGet(e) {
  try {
    const resource = e && e.parameter && e.parameter.resource;
    const compact = e && e.parameter && (String(e.parameter.compact || "") === "1"
      || String(e.parameter.compact || "").toLowerCase() === "true");

    if (resource === "users") {
      return buildResponse_({ ok: true, users: readUsers_(), hierarchy: readUserMaster_() }, e);
    }

    if (resource === "assets") {
      return buildResponse_({
        ok: true,
        assets: readAssets_(),
        deletedAssetIds: readDeletedAssetIdList_()
      }, e);
    }

    if (resource === "consumables") {
      return buildResponse_({ ok: true, consumables: readConsumables_() }, e);
    }

    if (resource === "documents") {
      return buildResponse_({ ok: true, documents: readDocuments_() }, e);
    }

    if (resource === "procurement") {
      return buildResponse_({ ok: true, procurement: readProcurement_() }, e);
    }

    if (resource === "attachmentsFolder") {
      try {
        return buildResponse_({ ok: true, folder: getAttachmentsFolderInfo_() }, e);
      } catch (error) {
        return buildResponse_({
          ok: false,
          needsDriveAuth: true,
          error: error.message
        }, e);
      }
    }

    if (resource === "hierarchy") {
      return buildResponse_({ ok: true, hierarchy: readUserMaster_() }, e);
    }

    // compact=1: list payload for portal boot/refresh — tickets + users + hierarchy only,
    // with heavy note/base64 content trimmed. Frontend requests this on every refresh.
    // lite=1: skip TaskAudit join + skip Notes column read (fastest auto-refresh / boot).
    // Notes catch up on full (non-lite) compact refresh; client keeps local notes meanwhile.
    if (compact) {
      const lite = e && e.parameter && (String(e.parameter.lite || "") === "1"
        || String(e.parameter.lite || "").toLowerCase() === "true");
      const tickets = readTickets_({
        includeAudit: !lite,
        omitNotes: lite
      }).map(compactTicketForList_);
      const payload = {
        ok: true,
        compact: true,
        lite: Boolean(lite),
        notesOmitted: Boolean(lite),
        tickets: tickets
      };
      // Users/hierarchy already cached client-side; skip sheet reads on lite polls.
      if (!lite) {
        payload.users = readUsersCached_();
        payload.hierarchy = readUserMasterCached_();
      }
      return buildResponse_(payload, e);
    }

    const tickets = readTickets_();
    const users = readUsers_();
    const assets = readAssets_();
    const documents = readDocuments_();
    const procurement = readProcurement_();
    const hierarchy = readUserMaster_();
    return buildResponse_({
      ok: true,
      tickets: tickets,
      users: users,
      assets: assets,
      documents: documents,
      procurement: procurement,
      hierarchy: hierarchy
    }, e);
  } catch (error) {
    return buildResponse_({ ok: false, error: error.message }, e);
  }
}

/**
 * Shrink list payloads: drop base64 images, keep Drive screenshot URLs + note text.
 * Does not truncate note body (avoids clobbering richer local remarks on merge).
 */
function compactTicketForList_(ticket) {
  const source = ticket || {};
  const notes = String(source.Notes || source.Remarks || "");
  const cleaned = notes.replace(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g, "[image]");
  const links = extractScreenshotLinksFromNotes_(cleaned);
  const text = stripScreenshotMetadata_(cleaned)
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  let compactNotes = text;
  if (links.length) {
    compactNotes = (compactNotes ? compactNotes + "\n" : "")
      + links.map(function(url, index) {
        return "Screenshot " + (index + 1) + ": " + url;
      }).join("\n");
  }
  const out = Object.assign({}, source, {
    Notes: compactNotes,
    Remarks: compactNotes
  });
  if (out.NotesHtml) delete out.NotesHtml;
  if (out.ScreenshotUrls) delete out.ScreenshotUrls;
  if (out.screenshots) delete out.screenshots;
  return out;
}

function readDeferredPostSaveQueue_() {
  const props = PropertiesService.getScriptProperties();
  try {
    return JSON.parse(props.getProperty(DEFERRED_POST_SAVE_PROP_) || "{}") || {};
  } catch (error) {
    Logger.log(error);
    return {};
  }
}

function writeDeferredPostSaveQueue_(queue) {
  PropertiesService.getScriptProperties().setProperty(
    DEFERRED_POST_SAVE_PROP_,
    JSON.stringify(queue || {})
  );
}

function clearDeferredPostSaveQueue_() {
  PropertiesService.getScriptProperties().deleteProperty(DEFERRED_POST_SAVE_PROP_);
}

function clearDeferredPostSaveTriggers_() {
  try {
    CacheService.getScriptCache().remove(DEFERRED_POST_SAVE_TRIGGER_CACHE_KEY_);
  } catch (cacheError) {
    Logger.log(cacheError);
  }
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === DEFERRED_POST_SAVE_HANDLER_) {
      try {
        ScriptApp.deleteTrigger(trigger);
      } catch (error) {
        Logger.log(error);
      }
    }
  });
}

/**
 * Coalesce non-critical post-save work into one ~30s one-shot trigger so
 * doPost can return immediately after writing ticket rows.
 * Approval emails + recurring kicks are deferred here too (not on the save
 * critical path). Avoid ScriptApp.getProjectTriggers() here — it is slow.
 */
function scheduleDeferredPostSaveWork_(options) {
  const opts = options || {};
  const queue = readDeferredPostSaveQueue_();
  if (opts.audit !== false) queue.audit = true;
  if (opts.projects !== false) queue.projects = true;
  if (opts.taskEmails) queue.taskEmails = true;
  if (opts.approvalEmails) queue.approvalEmails = true;
  if (opts.recurring) queue.recurring = true;
  queue.requestedAt = Date.now();
  writeDeferredPostSaveQueue_(queue);

  const cache = CacheService.getScriptCache();
  try {
    if (cache.get(DEFERRED_POST_SAVE_TRIGGER_CACHE_KEY_)) {
      return;
    }
  } catch (cacheReadError) {
    Logger.log(cacheReadError);
  }

  try {
    cache.put(
      DEFERRED_POST_SAVE_TRIGGER_CACHE_KEY_,
      "1",
      DEFERRED_POST_SAVE_TRIGGER_CACHE_TTL_SEC_
    );
  } catch (cacheWriteError) {
    Logger.log(cacheWriteError);
  }

  try {
    ScriptApp.newTrigger(DEFERRED_POST_SAVE_HANDLER_)
      .timeBased()
      .after(DEFERRED_POST_SAVE_DELAY_MS_)
      .create();
  } catch (triggerError) {
    Logger.log(triggerError);
    try {
      cache.remove(DEFERRED_POST_SAVE_TRIGGER_CACHE_KEY_);
    } catch (cacheClearError) {
      Logger.log(cacheClearError);
    }
  }
}

function tryAcquireDeferredPostSaveLease_() {
  const cache = CacheService.getScriptCache();
  if (cache.get(DEFERRED_POST_SAVE_LEASE_KEY_)) {
    return false;
  }
  // putIfAbsent is not available on all runtimes; check-then-put is enough with TTL reclaim.
  cache.put(DEFERRED_POST_SAVE_LEASE_KEY_, String(Date.now()), DEFERRED_POST_SAVE_LEASE_TTL_SEC_);
  return true;
}

function releaseDeferredPostSaveLease_() {
  try {
    CacheService.getScriptCache().remove(DEFERRED_POST_SAVE_LEASE_KEY_);
  } catch (error) {
    Logger.log(error);
  }
}

function releaseWriteLock_(lock, lockAcquired) {
  if (!lockAcquired || !lock) return false;
  try {
    lock.releaseLock();
  } catch (releaseError) {
    Logger.log(releaseError);
  }
  return false;
}

function processDeferredPostSaveWork() {
  // Intentionally does NOT use LockService.getScriptLock(): that lock is reserved for
  // mutating doPost sheet writes so background audit/email work cannot block saves.
  if (!tryAcquireDeferredPostSaveLease_()) {
    clearDeferredPostSaveTriggers_();
    ScriptApp.newTrigger(DEFERRED_POST_SAVE_HANDLER_)
      .timeBased()
      .after(DEFERRED_POST_SAVE_DELAY_MS_)
      .create();
    return;
  }

  try {
    const queue = readDeferredPostSaveQueue_();
    clearDeferredPostSaveQueue_();
    clearDeferredPostSaveTriggers_();

    if (!queue || (!queue.audit && !queue.projects && !queue.taskEmails
      && !queue.approvalEmails && !queue.recurring)) {
      return;
    }

    if (queue.audit) {
      try {
        updateHiddenTaskAudit();
      } catch (error) {
        Logger.log(error);
      }
    }
    if (queue.projects) {
      try {
        syncProjectsWithTasks();
      } catch (error) {
        Logger.log(error);
      }
    }
    if (queue.taskEmails) {
      try {
        sendPendingTaskEmails();
      } catch (error) {
        Logger.log(error);
      }
    }
    if (queue.approvalEmails) {
      try {
        sendPendingCompletionApprovalEmails();
      } catch (error) {
        Logger.log(error);
      }
    }
    if (queue.recurring) {
      try {
        kickRecurringTicketsAfterSave_();
      } catch (error) {
        Logger.log(error);
      }
    }
  } finally {
    releaseDeferredPostSaveLease_();
  }
}

function doPost(e) {
  // Read-only sign-in must not take the sheet write lock or wait behind ticket saves.
  var externalLoginResponse = routeVerifyExternalLogin_(e);
  if (externalLoginResponse) return externalLoginResponse;

  const lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    // Short wait so a contended lock fails fast; client retries quietly.
    // LockService also auto-expires held locks (~30s) if a run dies mid-flight.
    lockAcquired = lock.tryLock(WRITE_LOCK_WAIT_MS_);
  } catch (lockError) {
    lockAcquired = false;
  }

  if (!lockAcquired) {
    return buildResponse_({
      ok: false,
      busy: true,
      retryAfterMs: 2000,
      error: "Sheet sync is temporarily locked. Retrying is safe — no data was written."
    }, e);
  }

  try {
    const raw = (e && e.postData && e.postData.contents != null)
      ? String(e.postData.contents).replace(/^\uFEFF/, "")
      : "";
    if (!raw) {
      return buildResponse_({
        ok: false,
        error: "Empty request body. The browser may have lost the POST on redirect — try again."
      }, e);
    }

    let data;
    try {
      data = JSON.parse(raw);
    } catch (parseError) {
      return buildResponse_({
        ok: false,
        error: "Invalid JSON in request body: " + parseError.message
      }, e);
    }

    if (data.action === "syncUsers") {
      writeUsers_(data.users || []);
      return buildResponse_({ ok: true }, e);
    }

    if (data.action === "syncUserMaster") {
      var actorName = String(data.actorName || data.actor || "").trim();
      var actorEmail = String(data.actorEmail || "").trim();
      if (!actorIsAdminLevel_(actorName, actorEmail)) {
        return buildResponse_({
          ok: false,
          error: "Only administrators can change UserMaster managers."
        }, e);
      }
      try {
        writeUserMaster_(data.hierarchy || []);
      } catch (hierarchyError) {
        return buildResponse_({
          ok: false,
          error: hierarchyError && hierarchyError.message
            ? hierarchyError.message
            : "Could not save UserMaster managers."
        }, e);
      }
      return buildResponse_({ ok: true, hierarchy: readUserMaster_() }, e);
    }

    if (data.action === "syncAssets") {
      markAssetsDeleted_(collectDeletedAssetIds_(data), data.assets || []);
      writeAssets_(data.assets || []);
      return buildResponse_({
        ok: true,
        deletedAssetIds: readDeletedAssetIdList_()
      }, e);
    }

    if (data.action === "deleteAssets" || data.action === "deleteAsset") {
      var deleteIds = collectDeletedAssetIds_(data);
      if (!deleteIds.length) {
        return buildResponse_({ ok: false, error: "Asset id is missing." }, e);
      }
      deleteAssetsById_(deleteIds);
      return buildResponse_({
        ok: true,
        assets: readAssets_(),
        deletedAssetIds: readDeletedAssetIdList_()
      }, e);
    }

    if (data.action === "syncConsumables") {
      writeConsumables_(data.consumables || []);
      return buildResponse_({ ok: true }, e);
    }

    if (data.action === "syncDocuments") {
      writeDocuments_(data.documents || []);
      return buildResponse_({ ok: true }, e);
    }

    if (data.action === "syncProcurement") {
      writeProcurement_(data.procurement || []);
      return buildResponse_({ ok: true }, e);
    }

    if (data.action === "uploadDocument") {
      // Drive I/O outside the write lock so ticket saves are never blocked by uploads.
      lockAcquired = releaseWriteLock_(lock, lockAcquired);
      const fileInfo = saveDocumentFile_(data);
      return buildResponse_({ ok: true, file: fileInfo }, e);
    }

    if (data.action === "uploadProcurementAttachment") {
      lockAcquired = releaseWriteLock_(lock, lockAcquired);
      const fileInfo = saveProcurementFile_(data);
      return buildResponse_({ ok: true, file: fileInfo }, e);
    }

    if (data.action === "uploadAssetDeclaration") {
      lockAcquired = releaseWriteLock_(lock, lockAcquired);
      const fileInfo = saveAssetDeclarationFile_(data);
      return buildResponse_({ ok: true, file: fileInfo }, e);
    }

    if (data.action === "deleteTicket") {
      const result = deleteTicket_(data);
      try {
        scheduleDeferredPostSaveWork_({ audit: true, projects: true });
      } catch (postDeleteError) {
        Logger.log(postDeleteError);
      }
      return buildResponse_({ ok: true, sheetRow: result.sheetRow, softDeleted: true }, e);
    }

    // sheetRow present ⇒ update, never append (even if action was omitted/stripped).
    const incomingSheetRow = Number(data.sheetRow) || 0;
    if (data.action === "updateTicket" || (!data.action && incomingSheetRow >= 2)) {
      // Sheet write under lock; approval email is fully deferred so Gmail latency
      // never blocks the save response (client already treats approval as pending).
      data.deferApprovalEmail = true;
      data.action = "updateTicket";
      const result = updateTicket_(data);
      const hadRecurrence = Boolean(result && (
        result.recurrence || result.needsRecurringKick
      ));
      lockAcquired = releaseWriteLock_(lock, lockAcquired);

      const needsApprovalEmail = result
        && result.approvalPending === true
        && (result._pendingApprovalEmail === true || !result.approvalSentTo);

      try {
        scheduleDeferredPostSaveWork_({
          audit: true,
          projects: true,
          approvalEmails: needsApprovalEmail,
          recurring: hadRecurrence
        });
      } catch (postUpdateError) {
        Logger.log(postUpdateError);
      }

      if (result) {
        delete result._pendingApprovalEmail;
        delete result._approvalEmailContext;
      }

      return buildResponse_({
        ok: result.ok !== false,
        sheetRow: Number(data.sheetRow) || Number(result.sheetRow) || 0,
        conflict: result.conflict === true,
        stale: result.stale === true,
        notes: result.notes,
        milestone: result.milestone,
        startDate: result.startDate,
        endDate: result.endDate,
        uploadedCount: result.uploadedCount,
        datesPersisted: result.datesPersisted === true,
        parentRemarkAppended: result.parentRemarkAppended === true,
        parentSheetRow: result.parentSheetRow || 0,
        parentNotes: result.parentNotes || "",
        status: result.status || "",
        ticketId: result.ticketId || "",
        lastUpdated: result.lastUpdated || "",
        closedOn: result.closedOn || "",
        approvalPending: result.approvalPending === true,
        approvalSentTo: result.approvalSentTo || "",
        approvalEmailError: result.approvalEmailError || "",
        approvalMessage: result.approvalMessage || "",
        approved: result.approved === true,
        error: result.error || "",
        deferredPostSave: true,
        deferredApprovalEmail: needsApprovalEmail,
        deferredRecurring: hadRecurrence,
        recurringCreated: 0
      }, e);
    }

    if (data.action === "uploadAttachments") {
      // Drive uploads run inside uploadTicketAttachmentsOnly_; release the doPost lock first.
      lockAcquired = releaseWriteLock_(lock, lockAcquired);
      const result = uploadTicketAttachmentsOnly_(data);
      return buildResponse_({
        ok: true,
        notes: result.notes,
        uploadedCount: result.uploadedCount,
        ticketId: result.ticketId || ""
      }, e);
    }

    if (data.action === "createTickets") {
      const items = Array.isArray(data.tickets) ? data.tickets : [];
      if (!items.length) {
        throw new Error("No tickets provided.");
      }

      const results = items.map(function(ticketData) {
        try {
          ticketData.deferApprovalEmail = true;
          const item = appendTicket_(ticketData);
          item.ok = true;
          if (item._pendingApprovalEmail) {
            item.deferredApprovalEmail = true;
          }
          delete item._pendingApprovalEmail;
          delete item._approvalEmailContext;
          return item;
        } catch (itemError) {
          Logger.log(itemError);
          return {
            ok: false,
            error: String(itemError.message || itemError),
            ticketId: String(ticketData.ticketId || ""),
            submissionId: String(ticketData.submissionId || "")
          };
        }
      });

      const hadRecurrence = results.some(function(item) {
        return item && item.ok !== false && (item.recurrence || item.needsRecurringKick);
      });
      lockAcquired = releaseWriteLock_(lock, lockAcquired);

      const successCount = results.filter(function(item) { return item.ok !== false; }).length;
      try {
        scheduleDeferredPostSaveWork_({
          audit: true,
          projects: true,
          taskEmails: true,
          approvalEmails: results.some(function(item) {
            return item.ok !== false && item.approvalPending === true;
          }),
          recurring: hadRecurrence
        });
      } catch (postAppendError) {
        Logger.log(postAppendError);
      }

      return buildResponse_({
        ok: successCount > 0,
        count: successCount,
        results: results,
        deferredPostSave: true,
        deferredRecurring: hadRecurrence,
        recurringCreated: 0,
        error: successCount === 0 ? "All ticket creates failed." : ""
      }, e);
    }

    if (data.action === "processRecurringTickets") {
      lockAcquired = releaseWriteLock_(lock, lockAcquired);
      const kick = kickRecurringTicketsAfterSave_();
      return buildResponse_({
        ok: kick.processOk !== false,
        created: kick.created || 0,
        advanced: kick.advanced || 0,
        triggerCreated: kick.triggerCreated === true,
        triggerError: kick.triggerError || "",
        error: kick.processError || ""
      }, e);
    }

    if (data.action) {
      throw new Error(`Unsupported action "${data.action}". Redeploy the Apps Script web app with the latest code.`);
    }

    // Create path only — never append when a sheet row was supplied (edit must update).
    if ((Number(data.sheetRow) || 0) >= 2) {
      throw new Error("A sheet row was provided without updateTicket. Refresh and try again — refusing to create a duplicate.");
    }

    data.deferApprovalEmail = true;
    const appendResult = appendTicket_(data);
    const needsAppendApprovalEmail = appendResult
      && appendResult.approvalPending === true
      && appendResult._pendingApprovalEmail === true;
    lockAcquired = releaseWriteLock_(lock, lockAcquired);

    if (appendResult) {
      delete appendResult._pendingApprovalEmail;
      delete appendResult._approvalEmailContext;
    }

    try {
      scheduleDeferredPostSaveWork_({
        audit: true,
        projects: true,
        taskEmails: true,
        approvalEmails: needsAppendApprovalEmail,
        recurring: Boolean(appendResult && (appendResult.recurrence || appendResult.needsRecurringKick))
      });
    } catch (postAppendError) {
      Logger.log(postAppendError);
    }

    return buildResponse_({
      ok: true,
      sheetRow: appendResult.sheetRow,
      notes: appendResult.notes,
      milestone: appendResult.milestone,
      startDate: appendResult.startDate,
      endDate: appendResult.endDate,
      uploadedCount: appendResult.uploadedCount,
      status: appendResult.status || "",
      ticketId: appendResult.ticketId || "",
      lastUpdated: appendResult.lastUpdated || "",
      closedOn: appendResult.closedOn || "",
      approvalPending: appendResult.approvalPending === true,
      approvalSentTo: appendResult.approvalSentTo || "",
      approvalMessage: appendResult.approvalMessage || "",
      approved: appendResult.approved === true,
      deferredPostSave: true,
      deferredApprovalEmail: needsAppendApprovalEmail,
      deferredRecurring: Boolean(appendResult && (appendResult.recurrence || appendResult.needsRecurringKick))
    }, e);
  } catch (error) {
    return buildResponse_({ ok: false, error: error.message }, e);
  } finally {
    // Always release on success, failure, timeout, and exception paths.
    releaseWriteLock_(lock, lockAcquired);
  }
}

/**
 * Read task rows. When omitNotes is true, skip the Notes column entirely so huge
 * base64 cells are never transferred from Sheets (biggest GET latency win).
 */
function readTicketGridValues_(sheet, lastRow, lastCol, notesIndex, omitNotes) {
  if (!omitNotes || notesIndex < 0 || notesIndex >= lastCol) {
    return sheet.getRange(2, 1, lastRow, lastCol).getValues();
  }

  const rowCount = lastRow - 1;
  const values = [];
  for (let r = 0; r < rowCount; r++) {
    values.push(new Array(lastCol).fill(""));
  }

  // Columns left of Notes (1-indexed end = notesIndex).
  if (notesIndex > 0) {
    const left = sheet.getRange(2, 1, lastRow, notesIndex).getValues();
    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < notesIndex; c++) {
        values[r][c] = left[r][c];
      }
    }
  }

  // Columns right of Notes.
  if (notesIndex + 1 < lastCol) {
    const rightStart = notesIndex + 2;
    const right = sheet.getRange(2, rightStart, lastRow, lastCol).getValues();
    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < right[r].length; c++) {
        values[r][notesIndex + 1 + c] = right[r][c];
      }
    }
  }

  return values;
}

function readTickets_(options) {
  const opts = options || {};
  const includeAudit = opts.includeAudit !== false;
  const omitNotes = opts.omitNotes === true;
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
  if (!sheet) {
    throw new Error(`Sheet "${TASKS_SHEET}" was not found.`);
  }

  // Ensure Recurrence columns exist so templates round-trip on GET after first deploy.
  const columnMap = ensureTasksColumns_(sheet);
  const lastRow = sheet.getLastRow();
  const sheetInfo = getTasksSheetHeaders_(sheet);
  // Same width rule as writeTicketToSheetRow_ — do not miss Milestone when trailing cells are empty.
  const lastCol = Math.max(
    sheet.getLastColumn(),
    sheetInfo.lastColumn,
    resolveColumnIndex_(columnMap, "milestone") + 1,
    resolveColumnIndex_(columnMap, "notes") + 1,
    resolveColumnIndex_(columnMap, "parentSheetRow") + 1,
    COLUMN_FALLBACK_INDICES_.ticketId + 1
  );
  if (lastRow < 2 || lastCol < 1) return [];

  const auditMap = includeAudit ? readTaskAuditMap_() : {};
  const notesIndex = resolveColumnIndex_(columnMap, "notes");
  const values = readTicketGridValues_(sheet, lastRow, lastCol, notesIndex, omitNotes);
  const tickets = [];

  for (let i = 0; i < values.length; i++) {
    const sheetRow = i + 2;
    const ticket = rowToTicket_(values[i], columnMap, sheetRow);
    if (!String(ticket.Task || "").trim()) continue;
    if (isSoftDeletedStatus_(ticket.Status)) continue;
    if (omitNotes) ticket.notesOmitted = true;
    tickets.push(includeAudit ? attachTicketAudit_(ticket, auditMap) : ticket);
  }

  return tickets;
}

function getTicketFieldValues_(data) {
  const milestone = toSheetDate_(data.Milestone);
  // Only default Start ← Milestone when Start was omitted (create / incomplete payload).
  // Do not treat an explicit blank Start as "use Milestone" — that silently rewrites Start.
  const hasStartKey = data && Object.prototype.hasOwnProperty.call(data, "Start date");
  const startDate = hasStartKey
    ? toSheetDate_(data["Start date"])
    : (toSheetDate_(data["Start date"]) || milestone);
  return {
    task: data.Task || "",
    priority: data.Priority || "",
    owner: String(data.Owner || data.owner || "").trim(),
    raisedBy: data["Raised By"] || "",
    status: data.Status || "",
    type: data.Type || "",
    startDate: startDate,
    endDate: toSheetDate_(data["End date"]),
    milestone: milestone,
    notes: data.Notes || data.Remarks || "",
    bhanuList: data["Bhanu List"] || "",
    parentSheetRow: Number(data.parentSheetRow || data["Parent Sheet Row"]) || "",
    ticketId: String(data.ticketId || data.TicketId || data["Ticket ID"] || "").trim(),
    recurrence: normalizeRecurrenceValue_(data.Recurrence || data.recurrence || ""),
    recurrenceNext: toSheetDate_(data.RecurrenceNext || data["Recurrence Next"] || data.recurrenceNext || ""),
    recurrenceParentId: String(
      data.RecurrenceParentId
      || data["Recurrence Parent Id"]
      || data.recurrenceParentId
      || ""
    ).trim(),
    outsideHours: normalizeOutsideHoursFlag_(data["Outside Hours"] || data.outsideHours || ""),
    company: normalizeCompany_(data.Company || data.company || ""),
    assignees: normalizeAssigneesValue_(
      data.Assignees || data.assignees || data.Owner || data.owner || ""
    )
  };
}

function parseAssignees_(value) {
  var text = String(value || "").trim();
  if (!text) return [];
  var parts = text.split(/[,;|/]+/);
  var out = [];
  var seen = {};
  for (var i = 0; i < parts.length; i++) {
    var name = String(parts[i] || "").trim();
    if (!name) continue;
    var key = name.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(name);
  }
  return out;
}

function normalizeAssigneesValue_(value) {
  return parseAssignees_(value).join(", ");
}

function ticketAssignees_(ticket) {
  if (!ticket) return [];
  var fromField = parseAssignees_(ticket.Assignees || ticket.assignees || "");
  if (fromField.length) return fromField;
  var owner = String(ticket.Owner || ticket.owner || "").trim();
  return owner ? [owner] : [];
}

function normalizeCompany_(value) {
  const code = String(value || "").trim().toUpperCase();
  return TICKET_COMPANIES_.indexOf(code) >= 0 ? code : "";
}

function readTicketCompanyFromRow_(sheet, columnMap, sheetRow) {
  var rowNum = Number(sheetRow) || 0;
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return "";
  var companyIndex = resolveColumnIndex_(columnMap, "company");
  if (companyIndex < 0) return "";
  return normalizeCompany_(sheet.getRange(rowNum, companyIndex + 1).getValue());
}

function inheritCompanyFromParent_(sheet, columnMap, fields) {
  if (!fields) return fields;
  var parentRow = Number(fields.parentSheetRow) || 0;
  if (parentRow < 2) return fields;
  var parentCompany = readTicketCompanyFromRow_(sheet, columnMap, parentRow);
  if (parentCompany) fields.company = parentCompany;
  return fields;
}

function cascadeCompanyToChildTickets_(sheet, columnMap, parentSheetRow, company) {
  var parentRow = Number(parentSheetRow) || 0;
  var wanted = normalizeCompany_(company);
  var companyIndex = resolveColumnIndex_(columnMap, "company");
  var parentIndex = resolveColumnIndex_(columnMap, "parentSheetRow");
  if (!sheet || parentRow < 2 || !wanted || companyIndex < 0 || parentIndex < 0) return 0;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  var numRows = lastRow - 1;
  var parentValues = sheet.getRange(2, parentIndex + 1, numRows, 1).getValues();
  var companyValues = sheet.getRange(2, companyIndex + 1, numRows, 1).getValues();
  var updated = 0;
  for (var i = 0; i < parentValues.length; i++) {
    if (Number(parentValues[i][0]) !== parentRow) continue;
    if (normalizeCompany_(companyValues[i][0]) === wanted) continue;
    sheet.getRange(i + 2, companyIndex + 1).setValue(wanted);
    updated++;
  }
  return updated;
}

function normalizeOutsideHoursFlag_(value) {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return "";
  if (text === "yes" || text === "y" || text === "true" || text === "1") return "Yes";
  return "";
}

const COLUMN_FALLBACK_INDICES_ = {
  task: 0,
  priority: 1,
  owner: 2,
  raisedBy: 3,
  status: 4,
  type: 5,
  startDate: 6,
  endDate: 7,
  milestone: 8,
  notes: 9,
  bhanuList: 10,
  parentSheetRow: 11,
  ticketId: 12
};

function resolveColumnIndex_(columnMap, key) {
  const mapped = columnMap[key];
  if (mapped >= 0) return mapped;
  return Object.prototype.hasOwnProperty.call(COLUMN_FALLBACK_INDICES_, key)
    ? COLUMN_FALLBACK_INDICES_[key]
    : -1;
}

/**
 * Write Start/End/Milestone by absolute column. Full-row setValues can ack success from
 * the in-memory array while the Milestone cell the next GET reads stays unchanged
 * (width/header-cache edge cases on wide Tasks sheets). Direct setValue closes that gap.
 */
function persistTicketDateCells_(sheet, sheetRow, columnMap, fields) {
  if (!sheet || !sheetRow || !fields) return;
  var specs = [
    { key: "startDate", value: fields.startDate },
    { key: "endDate", value: fields.endDate },
    { key: "milestone", value: fields.milestone }
  ];
  for (var i = 0; i < specs.length; i++) {
    var index = resolveColumnIndex_(columnMap, specs[i].key);
    if (index < 0) continue;
    var value = specs[i].value;
    sheet.getRange(sheetRow, index + 1).setValue(value === undefined || value === null ? "" : value);
  }
}

function applyTicketFieldsToRow_(row, columnMap, fields) {
  const assignments = {
    task: fields.task,
    priority: fields.priority,
    owner: fields.owner,
    raisedBy: fields.raisedBy,
    status: fields.status,
    type: fields.type,
    startDate: fields.startDate,
    endDate: fields.endDate,
    milestone: fields.milestone,
    notes: fields.notes,
    bhanuList: fields.bhanuList,
    parentSheetRow: fields.parentSheetRow || "",
    ticketId: fields.ticketId || "",
    recurrence: fields.recurrence || "",
    recurrenceNext: fields.recurrenceNext || "",
    recurrenceParentId: fields.recurrenceParentId || "",
    outsideHours: fields.outsideHours || "",
    company: fields.company || "",
    assignees: fields.assignees || fields.owner || ""
  };

  let requiredLength = row.length;
  Object.keys(assignments).forEach((key) => {
    const index = resolveColumnIndex_(columnMap, key);
    if (index >= 0) requiredLength = Math.max(requiredLength, index + 1);
  });
  while (row.length < requiredLength) row.push("");

  Object.keys(assignments).forEach((key) => {
    const index = resolveColumnIndex_(columnMap, key);
    if (index >= 0) {
      // Do not blank an existing ticketId with an empty incoming value.
      if (key === "ticketId" && !assignments[key] && row[index]) return;
      row[index] = assignments[key];
    }
  });

  return row;
}

function writeOwnerCell_(sheet, sheetRow, columnMap, ownerValue) {
  const owner = String(ownerValue || "").trim();
  if (!owner) return;
  const ownerIndex = resolveColumnIndex_(columnMap, "owner");
  if (ownerIndex < 0) return;
  sheet.getRange(sheetRow, ownerIndex + 1).setValue(owner);
}

function writeAssigneesCell_(sheet, sheetRow, columnMap, assigneesValue, ownerValue) {
  const assigneesIndex = resolveColumnIndex_(columnMap, "assignees");
  if (assigneesIndex < 0) return;
  const assignees = normalizeAssigneesValue_(assigneesValue || ownerValue || "");
  sheet.getRange(sheetRow, assigneesIndex + 1).setValue(assignees);
}

function invalidateTasksHeaderCache_() {
  tasksHeaderCache_ = null;
}

function getTasksSheetHeaders_(sheet) {
  const sheetId = sheet.getSheetId();
  if (tasksHeaderCache_ && tasksHeaderCache_.sheetId === sheetId) {
    return {
      headers: tasksHeaderCache_.headers.slice(),
      lastColumn: tasksHeaderCache_.lastColumn
    };
  }

  // Read only used columns once (avoid getMaxColumns + second getValues).
  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  tasksHeaderCache_ = {
    sheetId: sheetId,
    headers: headers.slice(),
    lastColumn: lastColumn
  };
  return {
    headers: headers.slice(),
    lastColumn: lastColumn
  };
}

function setTasksHeaderCache_(sheet, headers) {
  const trimmed = headers.slice();
  tasksHeaderCache_ = {
    sheetId: sheet.getSheetId(),
    headers: trimmed,
    lastColumn: Math.max(trimmed.length, 1)
  };
}

function formatTicketFieldDate_(value) {
  if (!value) return "";
  if (Object.prototype.toString.call(value) === "[object Date]") {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(value).trim();
}

function sheetDateKey_(value) {
  if (!value) return "";
  if (Object.prototype.toString.call(value) === "[object Date]") {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  return text;
}

/**
 * Calendar day for occurrence identity. Date cells and yyyy-MM-dd stay as-is.
 * Slash dates use day/month when the first number is > 12, and month/day when
 * the second number is > 12 (28/9/2026 and 9/28/2026 are the same day).
 */
function calendarDayKey_(value) {
  if (value === null || value === undefined || value === "") return "";
  if (Object.prototype.toString.call(value) === "[object Date]") {
    if (isNaN(value.getTime())) return "";
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  const text = String(value).trim();
  if (!text || isPlaceholderDate_(text)) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const slash = text.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  if (!slash) return "";
  let day = Number(slash[1]);
  let month = Number(slash[2]);
  const year = Number(slash[3]);
  if (month > 12 && day <= 12) {
    const swap = day;
    day = month;
    month = swap;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";
  return year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
}

function sheetDatesMatch_(left, right) {
  const a = sheetDateKey_(left);
  const b = sheetDateKey_(right);
  if (!a && !b) return true;
  return a === b;
}

function ensureTasksColumns_(sheet) {
  // Single header read + at most one header write for all missing columns.
  const sheetInfo = getTasksSheetHeaders_(sheet);
  const headers = sheetInfo.headers.slice();
  let changed = false;

  const columnMap = buildColumnMap_(headers);
  if (columnMap.milestone < 0) {
    const milestoneIndex = COLUMN_FALLBACK_INDICES_.milestone;
    while (headers.length <= milestoneIndex) headers.push("");
    headers[milestoneIndex] = "Milestone";
    changed = true;
  }

  const normalized = headers.map(function(header) {
    return normalizeHeader_(header);
  });
  if (normalized.indexOf("approval email sent") < 0) {
    headers.push("Approval Email Sent");
    changed = true;
  }

  const mapAfterApproval = buildColumnMap_(headers);
  if (mapAfterApproval.parentSheetRow < 0) {
    const parentIndex = COLUMN_FALLBACK_INDICES_.parentSheetRow;
    while (headers.length <= parentIndex) headers.push("");
    if (!String(headers[parentIndex] || "").trim()) {
      headers[parentIndex] = "Parent Sheet Row";
    } else {
      headers.push("Parent Sheet Row");
    }
    changed = true;
  }

  const mapAfterParent = buildColumnMap_(headers);
  if (mapAfterParent.ticketId < 0) {
    headers.push(TICKET_ID_HEADER_);
    changed = true;
  }

  const mapAfterTicketId = buildColumnMap_(headers);
  if (mapAfterTicketId.recurrence < 0) {
    headers.push(RECURRENCE_HEADER_);
    changed = true;
  }
  const mapAfterRecurrence = buildColumnMap_(headers);
  if (mapAfterRecurrence.recurrenceNext < 0) {
    headers.push(RECURRENCE_NEXT_HEADER_);
    changed = true;
  }
  const mapAfterRecurrenceNext = buildColumnMap_(headers);
  if (mapAfterRecurrenceNext.recurrenceParentId < 0) {
    headers.push(RECURRENCE_PARENT_ID_HEADER_);
    changed = true;
  }
  const mapAfterRecurrenceParent = buildColumnMap_(headers);
  if (mapAfterRecurrenceParent.outsideHours < 0) {
    headers.push(OUTSIDE_HOURS_HEADER_);
    changed = true;
  }
  const mapAfterOutsideHours = buildColumnMap_(headers);
  if (mapAfterOutsideHours.company < 0) {
    headers.push(COMPANY_HEADER_);
    changed = true;
  }
  const mapAfterCompany = buildColumnMap_(headers);
  if (mapAfterCompany.assignees < 0) {
    headers.push(ASSIGNEES_HEADER_);
    changed = true;
  }

  if (changed) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    setTasksHeaderCache_(sheet, headers);
  }

  return buildColumnMap_(headers);
}

function ensureTasksMilestoneColumn_(sheet) {
  return ensureTasksColumns_(sheet);
}

function ensureTasksParentColumn_(sheet) {
  return ensureTasksColumns_(sheet);
}

function ensureTasksApprovalEmailColumn_(sheet) {
  ensureTasksColumns_(sheet);
  const sheetInfo = getTasksSheetHeaders_(sheet);
  const normalized = sheetInfo.headers.map(function(header) {
    return normalizeHeader_(header);
  });
  return normalized.indexOf("approval email sent");
}

function ensureTasksTicketIdColumn_(sheet) {
  return ensureTasksColumns_(sheet);
}

function shouldAppendSubtaskCompletion_(oldStatus, ticket) {
  const parentRow = Number(ticket.parentSheetRow || ticket["Parent Sheet Row"]);
  if (!parentRow || parentRow < 2) return false;
  return !isCompletedStatus(oldStatus) && isCompletedStatus(ticket.Status);
}

function identityFieldCandidates_(data, keys) {
  const values = [];
  const seen = {};
  keys.forEach(function(key) {
    const value = String(data[key] || "").trim();
    if (!value) return;
    const normalized = normalizeTicketIdentity_(value);
    if (seen[normalized]) return;
    seen[normalized] = true;
    values.push(value);
  });
  return values;
}

function assertRowIdentityMatch_(ticket, data, sheetRow) {
  const expectedTicketId = String(data.ticketId || data.TicketId || data["Ticket ID"] || "").trim();
  const actualTicketId = String(ticket.ticketId || "").trim();

  // Prefer pre-edit identity fields so renaming Task/Owner is not treated as a wrong-row write.
  // Also accept the incoming Task/Owner so a retry after a successful-but-unacked write still matches.
  const taskCandidates = identityFieldCandidates_(data, [
    "identityTask",
    "expectedTask",
    "originalTask",
    "Task"
  ]);
  const ownerCandidates = identityFieldCandidates_(data, [
    "identityOwner",
    "expectedOwner",
    "originalOwner",
    "Owner"
  ]);

  const actualTask = normalizeTicketIdentity_(ticket.Task);
  const actualOwner = normalizeTicketIdentity_(ticket.Owner);
  const taskMatched = !taskCandidates.length || taskCandidates.some(function(candidate) {
    return normalizeTicketIdentity_(candidate) === actualTask;
  });
  const ownerMatched = !ownerCandidates.length || ownerCandidates.some(function(candidate) {
    return normalizeTicketIdentity_(candidate) === actualOwner;
  });
  const rowIdentityMatched = taskMatched && ownerMatched;

  // Stable Ticket ID is authoritative when it matches. A mismatched client id (often
  // invented on edit when local storage lacked Ticket ID) must not reject a rename
  // when identityTask/Owner still point at this row — server keeps its own ticketId.
  if (expectedTicketId && actualTicketId) {
    if (expectedTicketId === actualTicketId) return;
    if (!rowIdentityMatched) {
      throw new Error("Ticket row " + sheetRow + " does not match ticketId. Refresh and try again.");
    }
    return;
  }

  if (taskCandidates.length && !taskMatched) {
    throw new Error("Ticket row " + sheetRow + " does not match the selected task. Refresh and try again.");
  }

  if (ownerCandidates.length && !ownerMatched) {
    throw new Error("Ticket row " + sheetRow + " does not match the selected owner. Refresh and try again.");
  }
}

function createTicketId_() {
  return Utilities.getUuid();
}

function nowIsoStamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
}

function appendSubtaskCompletionToParent_(sheet, columnMap, subtask) {
  const parentRow = Number(subtask.parentSheetRow || subtask["Parent Sheet Row"]);
  if (!parentRow || parentRow < 2 || parentRow > sheet.getLastRow()) return null;

  const sheetInfo = getTasksSheetHeaders_(sheet);
  const notesIndex = resolveColumnIndex_(columnMap, "notes");
  if (notesIndex < 0) return null;

  // Read only what we need for identity + notes. Never rewrite the full parent row —
  // a full-row setValues here races Milestone/Status edits and snaps them back.
  const parentRowValues = sheet.getRange(parentRow, 1, 1, sheetInfo.lastColumn).getValues()[0];
  const parent = rowToTicket_(parentRowValues, columnMap, parentRow);
  if (isSoftDeletedStatus_(parent.Status)) return null;

  // Prefer parent ticketId when provided; otherwise require Task match when available.
  const expectedParentTask = String(subtask.parentTask || "").trim();
  if (expectedParentTask && normalizeTicketIdentity_(parent.Task) !== normalizeTicketIdentity_(expectedParentTask)) {
    throw new Error("Parent sheet row " + parentRow + " does not match the parent task. Refresh and try again.");
  }

  const dateStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  const summary = stripScreenshotMetadata_(subtask.Notes || subtask.Remarks || subtask.Task || "");
  const appendLine = "[Sub-task completed " + dateStr + "] " + String(subtask.Task || "Sub-task").trim()
    + (summary ? " — " + summary : "");

  const existingNotes = String(parentRowValues[notesIndex] || parent.Notes || "").trim();
  const nextNotes = mergeScreenshotNotes_(existingNotes, appendLine);
  sheet.getRange(parentRow, notesIndex + 1).setValue(nextNotes);
  return {
    appended: true,
    parentSheetRow: parentRow,
    notes: String(nextNotes || "")
  };
}

function isSoftDeletedStatus_(status) {
  return normalizeTicketIdentity_(status) === normalizeTicketIdentity_(SOFT_DELETED_STATUS_);
}

function buildTicketSyncResult_(data, enriched, fields, sheetRow, workflow) {
  const result = {
    notes: String(enriched.Notes || enriched.Remarks || "").trim(),
    milestone: formatTicketFieldDate_(data.Milestone) || formatTicketFieldDate_(fields.milestone),
    startDate: formatTicketFieldDate_(data["Start date"]) || formatTicketFieldDate_(fields.startDate),
    endDate: formatTicketFieldDate_(data["End date"]) || formatTicketFieldDate_(fields.endDate),
    uploadedCount: (data.attachments || []).length,
    status: fields.status || "",
    ticketId: fields.ticketId || data.ticketId || "",
    lastUpdated: nowIsoStamp_(),
    approvalPending: isPendingApprovalStatus_(fields.status),
    approvalSentTo: "",
    approvalMessage: workflow && workflow.message ? workflow.message : "",
    approved: workflow && workflow.approved === true
  };
  if (sheetRow) {
    result.sheetRow = sheetRow;
  }
  if (workflow && workflow.approvalSent && workflow.manager) {
    result.approvalSentTo = String(workflow.manager.email || "").trim();
  }
  return result;
}

function resolveActorName_(data) {
  return String(data.actorName || data["Actor Name"] || "").trim();
}

function resolveActorEmail_(data) {
  return String(data.actorEmail || data["Actor Email"] || "").trim().toLowerCase();
}

function actorMatchesUserMaster_(actorName, actorEmail, userEntry) {
  if (!userEntry) return false;
  if (namesMatchUserMaster_(actorName, userEntry.user)) return true;
  const entryEmail = String(userEntry.email || "").trim().toLowerCase();
  return Boolean(actorEmail && entryEmail && actorEmail === entryEmail);
}

function prepareTicketSave_(data, oldTicket) {
  assertCompletedHasEndDate_(data);
  assertJuniorCannotComplete_(data, oldTicket);
  const enriched = enrichTicketNotesWithDriveAttachments_(data);
  const fields = getTicketFieldValues_(enriched);
  const owner = fields.owner || (oldTicket && oldTicket.Owner) || "";
  const workflow = resolveTicketWorkflow_(
    oldTicket,
    fields.status,
    fields.type,
    owner,
    resolveActorName_(data),
    resolveActorEmail_(data)
  );
  fields.status = workflow.status;

  // Recurring series head: keep RecurrenceNext filled so the time-driven job can fire.
  // Every recurring task uses the current date as Milestone.
  // RecurrenceParentId may remain set for lineage after a chain handoff.
  // This row already is the occurrence for its start day. RecurrenceNext on or
  // before that day makes the post-save kick append a second open ticket.
  if (fields.recurrence) {
    fields.milestone = toSheetDate_(todaySheetDateKey_());
    const startKey = calendarDayKey_(fields.startDate)
      || calendarDayKey_(fields.milestone)
      || todaySheetDateKey_();
    let nextKey = calendarDayKey_(fields.recurrenceNext);
    const oldNext = oldTicket ? calendarDayKey_(oldTicket.RecurrenceNext) : "";
    if (oldNext && oldNext > startKey && (!nextKey || nextKey <= startKey)) {
      nextKey = oldNext;
    }
    if (!nextKey || nextKey <= startKey) {
      nextKey = advanceRecurrenceDateKey_(startKey, fields.recurrence);
    }
    fields.recurrenceNext = toSheetDate_(nextKey);
  } else {
    fields.recurrence = "";
    fields.recurrenceNext = "";
    // Preserve parent link on generated children unless client clears it.
    if (!fields.recurrenceParentId && oldTicket && oldTicket.RecurrenceParentId) {
      fields.recurrenceParentId = String(oldTicket.RecurrenceParentId || "").trim();
    }
  }

  return {
    enriched: enriched,
    fields: fields,
    workflow: workflow
  };
}

function markApprovalEmailSent_(sheet, sheetRow, value) {
  if (!sheet || !sheetRow || sheetRow < 2) return;
  const approvalCol = ensureTasksApprovalEmailColumn_(sheet);
  sheet.getRange(sheetRow, approvalCol + 1).setValue(value);
}

function sendApprovalEmailIfNeeded_(data, savedTicket, workflow, sheet, sheetRow) {
  if (!workflow || !workflow.approvalSent) {
    return { to: "", error: "" };
  }

  const resolved = resolveManagerEmailForOwner_(savedTicket.Owner || savedTicket.owner);
  if (!resolved.managerEmail) {
    if (sheet && sheetRow) {
      markApprovalEmailSent_(sheet, sheetRow, resolved.error || "Manager email not found in UserMaster.");
    }
    return { to: "", error: resolved.error || "Manager email not found in UserMaster." };
  }

  try {
    const managerEntry = { user: resolved.managerName, email: resolved.managerEmail };
    const requester = resolveActorName_(data);
    if (workflow.approvalKind === "project-type") {
      sendTaskProjectTypeApprovalEmail_(savedTicket, managerEntry, requester);
    } else {
      sendTaskCompletionApprovalEmail_(savedTicket, managerEntry, requester);
    }
    if (sheet && sheetRow) {
      markApprovalEmailSent_(sheet, sheetRow, "Yes");
    }
    return { to: resolved.managerEmail, error: "" };
  } catch (emailError) {
    Logger.log(emailError);
    const errorText = String(emailError.message || emailError);
    if (sheet && sheetRow) {
      markApprovalEmailSent_(sheet, sheetRow, errorText);
    }
    return { to: "", error: errorText };
  }
}

/**
 * Field-scoped update. When the client sends changedFields, only those columns come
 * from the payload; every other column keeps the current sheet value. A stale full-row
 * replay (another tab/device, or a retry built before a newer edit) therefore cannot
 * roll back Milestone/Status/Notes it never changed. No changedFields = full write.
 */
function scopeTicketUpdateToChangedFields_(data, oldTicket, existingRow, notesIndex) {
  var changed = data && data.changedFields;
  if (!Array.isArray(changed) || !changed.length) return data;

  var wanted = {};
  for (var i = 0; i < changed.length; i++) {
    wanted[String(changed[i] || "").trim()] = true;
  }
  if (wanted.Remarks) wanted.Notes = true;
  if (wanted.Owner) wanted.Assignees = true;

  var scoped = Object.assign({}, data);
  var keepSheetValue = function(field, value) {
    if (!wanted[field]) scoped[field] = value;
  };
  keepSheetValue("Task", oldTicket.Task || "");
  keepSheetValue("Priority", oldTicket.Priority || "");
  keepSheetValue("Owner", oldTicket.Owner || "");
  keepSheetValue("Raised By", oldTicket["Raised By"] || "");
  keepSheetValue("Status", oldTicket.Status || "");
  keepSheetValue("Type", oldTicket.Type || "");
  keepSheetValue("Start date", oldTicket["Start date"] || "");
  keepSheetValue("End date", oldTicket["End date"] || "");
  keepSheetValue("Milestone", oldTicket.Milestone || "");
  keepSheetValue("Bhanu List", oldTicket["Bhanu List"] || "");
  keepSheetValue("Outside Hours", oldTicket["Outside Hours"] || "");
  keepSheetValue("Company", oldTicket.Company || "");
  keepSheetValue("Assignees", oldTicket.Assignees || oldTicket.Owner || "");
  keepSheetValue("parentSheetRow", oldTicket.parentSheetRow || "");
  keepSheetValue("Recurrence", oldTicket.Recurrence || "");
  keepSheetValue("RecurrenceNext", oldTicket.RecurrenceNext || "");
  keepSheetValue("RecurrenceParentId", oldTicket.RecurrenceParentId || "");
  if (!wanted.Owner) scoped.owner = oldTicket.Owner || "";
  if (!wanted.Notes) {
    var rawNotes = notesIndex >= 0 ? String(existingRow[notesIndex] || "") : String(oldTicket.Notes || "");
    scoped.Notes = rawNotes;
    scoped.Remarks = rawNotes;
  }
  return scoped;
}

function writeTicketToSheetRow_(sheet, sheetRow, data) {
  const columnMap = ensureTasksColumns_(sheet);
  const sheetInfo = getTasksSheetHeaders_(sheet);
  // Include every mapped ticket column. getLastColumn() can lag behind header width when
  // trailing cells are empty — truncating the write row dropped Milestone while the
  // in-memory datesPersisted check still passed.
  const lastColumn = Math.max(
    sheetInfo.lastColumn,
    COLUMN_FALLBACK_INDICES_.ticketId + 1,
    resolveColumnIndex_(columnMap, "milestone") + 1,
    resolveColumnIndex_(columnMap, "startDate") + 1,
    resolveColumnIndex_(columnMap, "endDate") + 1,
    resolveColumnIndex_(columnMap, "notes") + 1,
    resolveColumnIndex_(columnMap, "parentSheetRow") + 1,
    resolveColumnIndex_(columnMap, "recurrence") + 1,
    resolveColumnIndex_(columnMap, "recurrenceNext") + 1,
    resolveColumnIndex_(columnMap, "recurrenceParentId") + 1,
    resolveColumnIndex_(columnMap, "outsideHours") + 1,
    resolveColumnIndex_(columnMap, "company") + 1,
    resolveColumnIndex_(columnMap, "assignees") + 1
  );
  const existingRow = sheet.getRange(sheetRow, 1, 1, lastColumn).getValues()[0].slice();
  const oldTicket = rowToTicket_(existingRow, columnMap, sheetRow);
  assertRowIdentityMatch_(oldTicket, data, sheetRow);
  if (isSoftDeletedStatus_(oldTicket.Status)) {
    throw new Error("Ticket row " + sheetRow + " was deleted. Refresh and try again.");
  }

  // Merge incoming Notes with existing screenshot links so updates cannot wipe Drive URLs.
  const notesIndex = resolveColumnIndex_(columnMap, "notes");
  if (notesIndex >= 0) {
    const existingNotes = String(existingRow[notesIndex] || "").trim();
    data = Object.assign({}, data, {
      Notes: mergeScreenshotNotes_(existingNotes, data.Notes || data.Remarks || ""),
      Remarks: mergeScreenshotNotes_(existingNotes, data.Remarks || data.Notes || "")
    });
  }

  // On update, the sheet's Ticket ID always wins so a client-invented UUID cannot
  // fork identity or fail a normal edit. Assign only when the row has none yet.
  if (oldTicket.ticketId) {
    data = Object.assign({}, data, { ticketId: oldTicket.ticketId });
  } else if (!data.ticketId) {
    data = Object.assign({}, data, { ticketId: createTicketId_() });
  }

  data = scopeTicketUpdateToChangedFields_(data, oldTicket, existingRow, notesIndex);

  const oldStatus = oldTicket.Status;
  const prepared = prepareTicketSave_(data, oldTicket);
  const enriched = prepared.enriched;
  const fields = prepared.fields;
  const workflow = prepared.workflow;
  inheritCompanyFromParent_(sheet, columnMap, fields);

  // Stale Pending Approval must not undo manager Completed.
  if (isCompletedStatus(oldStatus) && isPendingApprovalStatus_(fields.status)
    && !(workflow && workflow.approvalKind === "project-type")) {
    return {
      ok: false,
      conflict: true,
      stale: true,
      error: "Ticket is already Completed. Refresh and try again.",
      notes: String(oldTicket.Notes || "").trim(),
      milestone: oldTicket.Milestone || "",
      startDate: oldTicket["Start date"] || "",
      endDate: oldTicket["End date"] || "",
      uploadedCount: 0,
      datesPersisted: true,
      parentRemarkAppended: false,
      parentSheetRow: 0,
      status: oldStatus,
      ticketId: oldTicket.ticketId || "",
      lastUpdated: oldTicket.lastUpdated || "",
      approvalPending: false,
      approvalSentTo: "",
      approvalEmailError: "",
      approvalMessage: "Stale Pending Approval overwrite blocked.",
      approved: false
    };
  }

  // Completed → Not started / reopen requires manager (or explicit expectedStatus Completed).
  if (isCompletedStatus(oldStatus) && !isCompletedStatus(fields.status) && !isPendingApprovalStatus_(fields.status)) {
    const actorName = resolveActorName_(data);
    const actorEmail = resolveActorEmail_(data);
    const maps = readUserMasterMaps_();
    if (!canUserApproveCompletion_(actorName, actorEmail, fields.owner || oldTicket.Owner, maps)) {
      const expected = String(data.expectedStatus || data.lastKnownStatus || "").trim();
      if (!isCompletedStatus(expected)) {
        return {
          ok: false,
          conflict: true,
          stale: true,
          error: "Only the owner's manager can reopen a Completed task. Refresh and try again.",
          notes: String(oldTicket.Notes || "").trim(),
          milestone: oldTicket.Milestone || "",
          startDate: oldTicket["Start date"] || "",
          endDate: oldTicket["End date"] || "",
          uploadedCount: 0,
          datesPersisted: true,
          parentRemarkAppended: false,
          parentSheetRow: 0,
          status: oldStatus,
          ticketId: oldTicket.ticketId || "",
          lastUpdated: oldTicket.lastUpdated || "",
          approvalPending: false,
          approvalSentTo: "",
          approvalEmailError: "",
          approvalMessage: "Completed reopen blocked.",
          approved: false
        };
      }
    }
  }

  // Soft lastUpdated conflict check.
  const clientLastUpdated = String(data.lastUpdated || "").trim();
  const serverLastUpdated = String(oldTicket.lastUpdated || "").trim();
  if (clientLastUpdated && serverLastUpdated && clientLastUpdated !== serverLastUpdated) {
    // Allow write but flag conflict so client can surface a message; last writer still wins
    // after identity checks. Prefer adopting server stamp on response.
  }

  const row = existingRow.slice();
  applyTicketFieldsToRow_(row, columnMap, fields);
  // setValues requires exact width. Trim/pad so a longer in-memory row cannot throw
  // or silently skip trailing columns (Milestone lives near the right edge on older sheets).
  const writeRow = row.slice(0, lastColumn);
  while (writeRow.length < lastColumn) writeRow.push("");
  sheet.getRange(sheetRow, 1, 1, lastColumn).setValues([writeRow]);
  // Belt-and-suspenders: date cells by column index. Full-row writes have been
  // observed to ack datesPersisted from memory while GET still returned the old Milestone.
  persistTicketDateCells_(sheet, sheetRow, columnMap, fields);
  SpreadsheetApp.flush();

  // Re-read the row we wrote — never trust the in-memory array for datesPersisted.
  const savedRow = sheet.getRange(sheetRow, 1, 1, lastColumn).getValues()[0];
  const savedTicket = rowToTicket_(savedRow, columnMap, sheetRow);
  if (!(Number(savedTicket.parentSheetRow) > 0)) {
    cascadeCompanyToChildTickets_(sheet, columnMap, sheetRow, savedTicket.Company || fields.company);
  }
  // Only one series head may keep Recurrence checked — clear older/sibling heads.
  if (fields.recurrence) {
    try {
      clearOtherSeriesRecurrenceHeads_(sheet, columnMap, savedTicket);
    } catch (clearError) {
      Logger.log("clearOtherSeriesRecurrenceHeads_ failed: " + clearError);
    }
  }
  if (!isCompletedStatus(oldStatus) && isCompletedStatus(savedTicket.Status)) {
    try {
      collapseOpenSeriesTwinsAfterComplete_(sheet, columnMap, savedTicket);
    } catch (collapseError) {
      Logger.log("collapseOpenSeriesTwinsAfterComplete_ failed: " + collapseError);
    }
  }
  const expectedMilestone = formatTicketFieldDate_(fields.milestone) || formatTicketFieldDate_(data.Milestone);
  const expectedStart = formatTicketFieldDate_(fields.startDate);
  const expectedEnd = formatTicketFieldDate_(fields.endDate);
  const datesPersisted = sheetDatesMatch_(savedTicket.Milestone, expectedMilestone)
    && sheetDatesMatch_(savedTicket["Start date"], expectedStart)
    && sheetDatesMatch_(savedTicket["End date"], expectedEnd);

  let parentRemarkAppended = false;
  let parentSheetRow = 0;
  let parentNotes = "";
  if (shouldAppendSubtaskCompletion_(oldStatus, savedTicket)) {
    const parentResult = appendSubtaskCompletionToParent_(sheet, columnMap, savedTicket);
    if (parentResult && parentResult.appended) {
      parentRemarkAppended = true;
      parentSheetRow = Number(parentResult.parentSheetRow) || Number(savedTicket.parentSheetRow) || 0;
      parentNotes = String(parentResult.notes || "");
    }
  }

  const approvalEmailResult = data.deferApprovalEmail === true
    ? { to: "", error: "" }
    : sendApprovalEmailIfNeeded_(data, savedTicket, workflow, sheet, sheetRow);
  const lastUpdated = nowIsoStamp_();

  const result = {
    ok: true,
    conflict: Boolean(clientLastUpdated && serverLastUpdated && clientLastUpdated !== serverLastUpdated),
    notes: String(savedTicket.Notes || savedTicket.Remarks || enriched.Notes || enriched.Remarks || "").trim(),
    milestone: savedTicket.Milestone || expectedMilestone,
    startDate: savedTicket["Start date"] || expectedStart,
    endDate: savedTicket["End date"] || expectedEnd,
    uploadedCount: (data.attachments || []).length,
    datesPersisted: datesPersisted,
    parentRemarkAppended: parentRemarkAppended,
    parentSheetRow: parentSheetRow,
    parentNotes: parentNotes,
    status: savedTicket.Status,
    ticketId: savedTicket.ticketId || fields.ticketId || "",
    lastUpdated: lastUpdated,
    approvalPending: isPendingApprovalStatus_(savedTicket.Status),
    approvalSentTo: approvalEmailResult.to || "",
    approvalEmailError: approvalEmailResult.error || "",
    approvalMessage: workflow.message || "",
    approved: workflow.approved === true,
    closedOn: rememberClientClosedOn_(
      savedTicket.Task || data.Task,
      savedTicket.Owner || fields.owner,
      savedTicket.Status || fields.status,
      data.closedOn
    ),
    recurrence: fields.recurrence || "",
    recurrenceNext: formatTicketFieldDate_(fields.recurrenceNext) || formatTicketFieldDate_(savedTicket.RecurrenceNext) || "",
    recurrenceParentId: fields.recurrenceParentId || ""
  };

  if (fields.recurrence) {
    // Hourly trigger + catch-up runs via deferred post-save — never block doPost.
    result.needsRecurringKick = true;
  }

  if (data.deferApprovalEmail === true && workflow && workflow.approvalSent) {
    result._pendingApprovalEmail = true;
    result._approvalEmailContext = {
      data: data,
      savedTicket: savedTicket,
      workflow: workflow,
      sheet: sheet,
      sheetRow: sheetRow
    };
  }

  return result;
}

function uploadTicketAttachmentsOnly_(data) {
  const sheetRow = Number(data.sheetRow);
  if (!sheetRow || sheetRow < 2) {
    throw new Error("A valid sheet row is required to upload attachments.");
  }

  const attachments = data.attachments || [];
  if (!attachments.length) {
    throw new Error("No screenshot attachments were provided.");
  }

  // Upload to Drive outside the sheet write lock so concurrent saves are not blocked.
  const driveLinks = saveTicketAttachments_(data);
  if (!driveLinks.length) {
    throw new Error("Could not upload screenshots to Google Drive. Redeploy Apps Script and allow Drive access.");
  }

  const lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    lockAcquired = lock.tryLock(WRITE_LOCK_WAIT_MS_);
    if (!lockAcquired) {
      throw new Error("Sheet sync is temporarily locked. Retrying is safe — no data was written.");
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
    if (!sheet) {
      throw new Error('Sheet "' + TASKS_SHEET + '" was not found.');
    }

    if (sheetRow > sheet.getLastRow()) {
      throw new Error("Ticket row " + sheetRow + " was not found in the sheet.");
    }

    const sheetInfo = getTasksSheetHeaders_(sheet);
    const columnMap = ensureTasksColumns_(sheet);
    const notesIndex = columnMap.notes;

    if (notesIndex < 0) {
      throw new Error('Missing "Notes" column in Tasks sheet.');
    }

    const row = sheet.getRange(sheetRow, 1, 1, sheetInfo.lastColumn).getValues()[0].slice();
    const existingTicket = rowToTicket_(row, columnMap, sheetRow);
    assertRowIdentityMatch_(existingTicket, data, sheetRow);
    if (isSoftDeletedStatus_(existingTicket.Status)) {
      throw new Error("Ticket row " + sheetRow + " was deleted. Refresh and try again.");
    }

    const existingNotes = String(row[notesIndex] || "").trim();
    const clientBase = stripScreenshotMetadata_(data.Notes || data.Remarks || "");
    const sheetBase = stripScreenshotMetadata_(existingNotes);
    const baseText = sheetBase && (!clientBase || sheetBase.length >= clientBase.length)
      ? sheetBase
      : (clientBase || sheetBase);
    const notes = mergeNotesWithNewDriveLinks_(baseText, existingNotes, driveLinks);
    row[notesIndex] = notes;
    sheet.getRange(sheetRow, 1, 1, sheetInfo.lastColumn).setValues([row]);

    return {
      notes: notes,
      uploadedCount: driveLinks.length,
      ticketId: existingTicket.ticketId || ""
    };
  } finally {
    releaseWriteLock_(lock, lockAcquired);
  }
}

function ticketToRow_(data) {
  return [
    data.Task || "",
    data.Priority || "",
    data.Owner || "",
    data["Raised By"] || "",
    data.Status || "",
    data.Type || "",
    toSheetDate_(data["Start date"]),
    toSheetDate_(data["End date"]),
    toSheetDate_(data.Milestone),
    data.Notes || data.Remarks || "",
    data["Bhanu List"] || ""
  ];
}

function rememberRecentTicketCreate_(ticketId, sheetRow) {
  const id = String(ticketId || "").trim();
  const row = Number(sheetRow) || 0;
  if (!id || row < 2) return;
  try {
    CacheService.getScriptCache().put("ticketCreate:" + id, String(row), 21600);
  } catch (cacheError) {
    Logger.log(cacheError);
  }
}

function readRecentTicketCreateRow_(ticketId) {
  const id = String(ticketId || "").trim();
  if (!id) return 0;
  try {
    return Number(CacheService.getScriptCache().get("ticketCreate:" + id)) || 0;
  } catch (cacheError) {
    Logger.log(cacheError);
    return 0;
  }
}

function readTicketAtSheetRow_(sheet, columnMap, sheetRow) {
  const rowNumber = Number(sheetRow) || 0;
  if (!sheet || rowNumber < 2 || rowNumber > sheet.getLastRow()) return null;
  const sheetInfo = getTasksSheetHeaders_(sheet);
  const row = sheet.getRange(rowNumber, 1, 1, sheetInfo.lastColumn).getValues()[0];
  return rowToTicket_(row, columnMap, rowNumber);
}

/**
 * Oldest non-deleted row with this Ticket ID. Create retries reuse the same id
 * and must update that row instead of appending another.
 */
function findActiveTicketByTicketId_(sheet, columnMap, ticketId) {
  const id = String(ticketId || "").trim();
  if (!id || !sheet) return null;

  const cachedRow = readRecentTicketCreateRow_(id);
  if (cachedRow >= 2) {
    const cachedTicket = readTicketAtSheetRow_(sheet, columnMap, cachedRow);
    if (cachedTicket
      && String(cachedTicket.ticketId || "").trim() === id
      && !isSoftDeletedStatus_(cachedTicket.Status)) {
      return cachedTicket;
    }
  }

  const idIndex = resolveColumnIndex_(columnMap, "ticketId");
  if (idIndex < 0) return null;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const idValues = sheet.getRange(2, idIndex + 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < idValues.length; i++) {
    if (String(idValues[i][0] || "").trim() !== id) continue;
    const ticket = readTicketAtSheetRow_(sheet, columnMap, i + 2);
    if (!ticket || isSoftDeletedStatus_(ticket.Status)) continue;
    rememberRecentTicketCreate_(id, ticket.sheetRow);
    return ticket;
  }
  return null;
}

function appendTicket_(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
  if (!sheet) {
    throw new Error(`Sheet "${TASKS_SHEET}" was not found.`);
  }

  const columnMap = ensureTasksColumns_(sheet);

  // Edit payloads that arrive as create (retry, omitted action, nested createTickets)
  // must update the existing row. Never append a second row for a known ticket.
  const requestedRow = Number(data.sheetRow) || 0;
  if (requestedRow >= 2 && requestedRow <= sheet.getLastRow()) {
    return writeTicketToSheetRow_(sheet, requestedRow, data);
  }

  if (!data.ticketId) {
    data = Object.assign({}, data, { ticketId: createTicketId_() });
  }
  const existingById = findActiveTicketByTicketId_(sheet, columnMap, data.ticketId);
  if (existingById && existingById.sheetRow) {
    Logger.log(
      "appendTicket_ idempotent update ticketId=" + data.ticketId
      + " row=" + existingById.sheetRow
    );
    return writeTicketToSheetRow_(sheet, existingById.sheetRow, data);
  }

  const sheetInfo = getTasksSheetHeaders_(sheet);
  const prepared = prepareTicketSave_(data, null);
  const enriched = prepared.enriched;
  const fields = prepared.fields;
  const workflow = prepared.workflow;
  inheritCompanyFromParent_(sheet, columnMap, fields);
  if (!fields.owner) {
    throw new Error("Owner is required for each ticket.");
  }
  if (!fields.ticketId) {
    fields.ticketId = data.ticketId || createTicketId_();
  }

  const row = new Array(Math.max(sheetInfo.lastColumn, COLUMN_FALLBACK_INDICES_.ticketId + 1)).fill("");
  applyTicketFieldsToRow_(row, columnMap, fields);
  sheet.appendRow(row);
  const sheetRow = sheet.getLastRow();
  writeOwnerCell_(sheet, sheetRow, columnMap, fields.owner);
  writeAssigneesCell_(sheet, sheetRow, columnMap, fields.assignees, fields.owner);
  rememberRecentTicketCreate_(fields.ticketId || data.ticketId, sheetRow);

  // Trust the appended row — skip a post-write getValues on the create path.
  const savedTicket = rowToTicket_(row, columnMap, sheetRow);
  if (shouldAppendSubtaskCompletion_("", savedTicket)) {
    appendSubtaskCompletionToParent_(sheet, columnMap, savedTicket);
  }

  const result = buildTicketSyncResult_(data, enriched, fields, sheetRow, workflow);
  result.ticketId = savedTicket.ticketId || fields.ticketId || "";
  result.lastUpdated = nowIsoStamp_();
  result.closedOn = rememberClientClosedOn_(
    savedTicket.Task || data.Task,
    savedTicket.Owner || fields.owner,
    savedTicket.Status || fields.status,
    data.closedOn
  );
  result.recurrence = fields.recurrence || "";
  result.recurrenceNext = formatTicketFieldDate_(fields.recurrenceNext) || "";
  result.recurrenceParentId = fields.recurrenceParentId || "";
  if (fields.recurrence) {
    // Hourly trigger + catch-up runs via deferred post-save — never block doPost.
    result.needsRecurringKick = true;
  }
  if (data.deferApprovalEmail === true && workflow && workflow.approvalSent) {
    result.approvalSentTo = "";
    result.approvalEmailError = "";
    result._pendingApprovalEmail = true;
    result._approvalEmailContext = {
      data: data,
      savedTicket: savedTicket,
      workflow: workflow,
      sheet: sheet,
      sheetRow: sheetRow
    };
  } else {
    const approvalEmailResult = sendApprovalEmailIfNeeded_(data, savedTicket, workflow, sheet, sheetRow);
    result.approvalSentTo = approvalEmailResult.to || "";
    result.approvalEmailError = approvalEmailResult.error || "";
  }
  return result;
}

function updateTicket_(data) {
  const sheetRow = Number(data.sheetRow);
  if (!sheetRow || sheetRow < 2) {
    throw new Error("A valid sheet row is required to update a ticket.");
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
  if (!sheet) {
    throw new Error(`Sheet "${TASKS_SHEET}" was not found.`);
  }

  if (sheetRow > sheet.getLastRow()) {
    throw new Error(`Ticket row ${sheetRow} was not found in the sheet.`);
  }

  return writeTicketToSheetRow_(sheet, sheetRow, data);
}

function removeTaskAuditEntry_(taskKey) {
  const auditSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("TaskAudit");
  if (!auditSheet || !taskKey) return;

  const lastRow = auditSheet.getLastRow();
  if (lastRow < 2) return;

  const keys = auditSheet.getRange(2, 1, lastRow, 1).getValues();
  for (let i = keys.length - 1; i >= 0; i--) {
    if (String(keys[i][0] || "").trim() === taskKey) {
      auditSheet.deleteRow(i + 2);
    }
  }
  invalidateScriptCacheKey_(TASK_AUDIT_CACHE_KEY_);
}

function normalizeTicketIdentity_(value) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function deleteTicket_(data) {
  const sheetRow = Number(data.sheetRow);
  if (!sheetRow || sheetRow < 2) {
    throw new Error("A valid sheet row is required to delete a ticket.");
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
  if (!sheet) {
    throw new Error(`Sheet "${TASKS_SHEET}" was not found.`);
  }

  if (sheetRow > sheet.getLastRow()) {
    throw new Error(`Ticket row ${sheetRow} was not found in the sheet.`);
  }

  const sheetInfo = getTasksSheetHeaders_(sheet);
  const columnMap = ensureTasksColumns_(sheet);
  const row = sheet.getRange(sheetRow, 1, 1, sheetInfo.lastColumn).getValues()[0].slice();
  const ticket = rowToTicket_(row, columnMap, sheetRow);
  assertRowIdentityMatch_(ticket, data, sheetRow);

  // Soft-delete: mark Status=Deleted so later rows keep stable sheetRow numbers.
  const statusIndex = resolveColumnIndex_(columnMap, "status");
  if (statusIndex < 0) {
    throw new Error('Missing "Status" column in Tasks sheet.');
  }
  row[statusIndex] = SOFT_DELETED_STATUS_;
  sheet.getRange(sheetRow, 1, 1, sheetInfo.lastColumn).setValues([row]);
  try {
    sheet.hideRows(sheetRow);
  } catch (hideError) {
    Logger.log(hideError);
  }

  const taskKey = buildTaskKey(ticket.Task, ticket.Owner);
  removeTaskAuditEntry_(taskKey);

  return { sheetRow: sheetRow, task: ticket.Task, owner: ticket.Owner, ticketId: ticket.ticketId || "" };
}

function invalidateScriptCacheKey_(key) {
  try {
    CacheService.getScriptCache().remove(key);
  } catch (error) {
    Logger.log(error);
  }
}

function readTaskAuditMap_() {
  const cache = CacheService.getScriptCache();
  try {
    const cached = cache.get(TASK_AUDIT_CACHE_KEY_);
    if (cached) {
      return JSON.parse(cached) || {};
    }
  } catch (cacheError) {
    Logger.log(cacheError);
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("TaskAudit");
  if (!sheet) return {};

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return {};

  // Read only key + date columns (A, C–E) instead of getDataRange across all columns.
  const keyValues = sheet.getRange(2, 1, lastRow, 1).getValues();
  const dateValues = sheet.getRange(2, 3, lastRow, 5).getValues();
  const map = {};

  for (let i = 0; i < keyValues.length; i++) {
    const key = String(keyValues[i][0] || "").trim();
    if (!key) continue;

    map[key] = {
      createdOn: dateValues[i][0],
      lastUpdated: dateValues[i][1],
      closedOn: dateValues[i][2]
    };
  }

  try {
    cache.put(TASK_AUDIT_CACHE_KEY_, JSON.stringify(map), TASK_AUDIT_CACHE_TTL_SEC_);
  } catch (putError) {
    // Cache has a size limit; skip when the audit map is too large.
    Logger.log(putError);
  }

  return map;
}

function attachTicketAudit_(ticket, auditMap) {
  const taskKey = String(ticket.Task || "").trim() + "||" + String(ticket.Owner || "").trim();
  const audit = auditMap[taskKey];

  if (!audit) return ticket;

  ticket.createdOn = formatTicketDateTime_(audit.createdOn);
  ticket.lastUpdated = formatTicketDateTime_(audit.lastUpdated);
  ticket.closedOn = formatTicketDateTime_(audit.closedOn);
  return ticket;
}

function ensureUsersSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(USERS_SHEET);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(USERS_SHEET);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(USER_HEADERS);
  }

  return sheet;
}

function readUsers_() {
  const sheet = ensureUsersSheet_();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  return values.slice(1)
    .filter((row) => String(row[0] || "").trim() && (String(row[1] || "").trim() || String(row[2] || "").trim()))
    .map((row) => rowToUser_(row));
}

function readUsersCached_() {
  const cache = CacheService.getScriptCache();
  try {
    const cached = cache.get(USERS_CACHE_KEY_);
    if (cached) return JSON.parse(cached) || [];
  } catch (error) {
    Logger.log(error);
  }
  const users = readUsers_();
  try {
    cache.put(USERS_CACHE_KEY_, JSON.stringify(users), META_CACHE_TTL_SEC_);
  } catch (putError) {
    Logger.log(putError);
  }
  return users;
}

function readUserMaster_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(USER_MASTER_SHEET);
  if (!sheet) return [];

  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  const headers = values[0].map(function(header) {
    return String(header || "").trim().toLowerCase();
  });
  const userCol = headers.indexOf("user");
  const managerCol = headers.indexOf("manager");
  const emailCol = headers.indexOf("email");

  if (userCol === -1) return [];

  return values.slice(1)
    .map(function(row) {
      return {
        user: String(row[userCol] || "").trim(),
        manager: managerCol >= 0 ? String(row[managerCol] || "").trim() : "",
        email: emailCol >= 0 ? String(row[emailCol] || "").trim() : ""
      };
    })
    .filter(function(entry) { return entry.user; });
}

function readUserMasterCached_() {
  const cache = CacheService.getScriptCache();
  try {
    const cached = cache.get(HIERARCHY_CACHE_KEY_);
    if (cached) return JSON.parse(cached) || [];
  } catch (error) {
    Logger.log(error);
  }
  const hierarchy = readUserMaster_();
  try {
    cache.put(HIERARCHY_CACHE_KEY_, JSON.stringify(hierarchy), META_CACHE_TTL_SEC_);
  } catch (putError) {
    Logger.log(putError);
  }
  return hierarchy;
}

function ensureUserMasterSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(USER_MASTER_SHEET);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(USER_MASTER_SHEET);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["User", "Manager", "Email"]);
  }
  return sheet;
}

function userMasterHeaderIndex_(headers, name) {
  const needle = String(name || "").trim().toLowerCase();
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i] || "").trim().toLowerCase() === needle) return i;
  }
  return -1;
}

function userMasterWouldCycle_(userName, managerName, rows) {
  const user = String(userName || "").trim();
  const manager = String(managerName || "").trim();
  if (!user || !manager) return false;
  if (namesMatchUserMaster_(user, manager)) return true;
  var walkerName = manager;
  var guard = 0;
  while (walkerName && guard < 20) {
    guard += 1;
    if (namesMatchUserMaster_(walkerName, user)) return true;
    var found = null;
    for (var i = 0; i < rows.length; i++) {
      if (namesMatchUserMaster_(rows[i].user, walkerName)) {
        found = rows[i];
        break;
      }
    }
    if (!found) return false;
    walkerName = String(found.manager || "").trim();
  }
  return false;
}

function writeUserMaster_(rows) {
  const incoming = Array.isArray(rows) ? rows : [];
  const sheet = ensureUserMasterSheet_();
  var values = sheet.getDataRange().getValues();
  if (!values.length) {
    sheet.appendRow(["User", "Manager", "Email"]);
    values = sheet.getDataRange().getValues();
  }

  var headers = values[0].map(function(header) {
    return String(header || "").trim();
  });
  var userCol = userMasterHeaderIndex_(headers, "user");
  var managerCol = userMasterHeaderIndex_(headers, "manager");
  var emailCol = userMasterHeaderIndex_(headers, "email");
  if (userCol === -1) {
    userCol = headers.length;
    sheet.getRange(1, userCol + 1).setValue("User");
    headers.push("User");
  }
  if (managerCol === -1) {
    managerCol = headers.length;
    sheet.getRange(1, managerCol + 1).setValue("Manager");
    headers.push("Manager");
  }
  if (emailCol === -1) {
    emailCol = headers.length;
    sheet.getRange(1, emailCol + 1).setValue("Email");
    headers.push("Email");
  }

  values = sheet.getDataRange().getValues();
  headers = values[0].map(function(header) {
    return String(header || "").trim();
  });
  userCol = userMasterHeaderIndex_(headers, "user");
  managerCol = userMasterHeaderIndex_(headers, "manager");
  emailCol = userMasterHeaderIndex_(headers, "email");

  const existing = [];
  for (var r = 1; r < values.length; r++) {
    existing.push({
      rowIndex: r,
      user: String(values[r][userCol] || "").trim(),
      manager: managerCol >= 0 ? String(values[r][managerCol] || "").trim() : "",
      email: emailCol >= 0 ? String(values[r][emailCol] || "").trim() : ""
    });
  }

  const nextRows = existing.map(function(entry) {
    return { user: entry.user, manager: entry.manager, email: entry.email };
  });

  incoming.forEach(function(raw) {
    const user = String(raw && raw.user || "").trim();
    if (!user) return;
    const manager = String(raw && raw.manager || "").trim();
    const email = String(raw && raw.email || "").trim();
    var matchIndex = -1;
    for (var i = 0; i < nextRows.length; i++) {
      const sameEmail = email && nextRows[i].email
        && email.toLowerCase() === String(nextRows[i].email || "").trim().toLowerCase();
      if (sameEmail || namesMatchUserMaster_(nextRows[i].user, user)) {
        matchIndex = i;
        break;
      }
    }
    if (matchIndex >= 0) {
      nextRows[matchIndex].manager = manager;
      if (email) nextRows[matchIndex].email = email;
    } else {
      nextRows.push({ user: user, manager: manager, email: email });
    }
  });

  nextRows.forEach(function(entry) {
    if (userMasterWouldCycle_(entry.user, entry.manager, nextRows)) {
      throw new Error("Manager for \"" + entry.user + "\" would create a reporting cycle.");
    }
  });

  const lastCol = Math.max(sheet.getLastColumn(), headers.length);
  for (var n = 0; n < nextRows.length; n++) {
    const entry = nextRows[n];
    var rowNumber = -1;
    for (var e = 0; e < existing.length; e++) {
      const sameEmail = entry.email && existing[e].email
        && entry.email.toLowerCase() === String(existing[e].email || "").trim().toLowerCase();
      if (sameEmail || namesMatchUserMaster_(existing[e].user, entry.user)) {
        rowNumber = existing[e].rowIndex + 1;
        break;
      }
    }
    if (rowNumber < 0) {
      const appended = [];
      for (var c = 0; c < lastCol; c++) appended.push("");
      appended[userCol] = entry.user;
      appended[managerCol] = entry.manager;
      appended[emailCol] = entry.email;
      sheet.appendRow(appended);
    } else {
      sheet.getRange(rowNumber, managerCol + 1).setValue(entry.manager);
      if (entry.email) sheet.getRange(rowNumber, emailCol + 1).setValue(entry.email);
    }
  }

  SpreadsheetApp.flush();
  invalidateScriptCacheKey_(HIERARCHY_CACHE_KEY_);
}

function writeUsers_(users) {
  const sheet = ensureUsersSheet_();
  const rows = users.map((user) => userToRow_(user));
  const output = [USER_HEADERS].concat(rows);

  sheet.clearContents();

  if (output.length) {
    sheet.getRange(1, 1, output.length, USER_HEADERS.length).setValues(output);
  }
  // Flush before cache rewrite so concurrent GETs cannot re-cache pre-write rows.
  SpreadsheetApp.flush();
  invalidateScriptCacheKey_(USERS_CACHE_KEY_);
  try {
    const fresh = readUsers_();
    CacheService.getScriptCache().put(
      USERS_CACHE_KEY_,
      JSON.stringify(fresh),
      META_CACHE_TTL_SEC_
    );
  } catch (putError) {
    Logger.log(putError);
  }
}

function ensureAssetsSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(ASSETS_SHEET);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(ASSETS_SHEET);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(ASSET_HEADERS);
  }

  return sheet;
}

function collectDeletedAssetIds_(data) {
  const ids = [];
  const seen = {};
  const pushId = function(value) {
    var id = "";
    if (value && typeof value === "object") {
      id = String(value.id || value.assetId || "").trim();
    } else {
      id = String(value || "").trim();
    }
    if (!id || seen[id]) return;
    seen[id] = true;
    ids.push(id);
  };
  const source = data || {};
  if (source.id) pushId(source.id);
  if (source.assetId) pushId(source.assetId);
  const lists = [source.ids, source.deletedIds, source.deletedAssetIds];
  var i;
  var j;
  for (i = 0; i < lists.length; i++) {
    const list = lists[i];
    if (!list || !list.length) continue;
    for (j = 0; j < list.length; j++) pushId(list[j]);
  }
  return ids;
}

function ensureDeletedAssetsSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(DELETED_ASSETS_SHEET);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(DELETED_ASSETS_SHEET);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(DELETED_ASSET_HEADERS);
  }

  return sheet;
}

function readDeletedAssetEntries_() {
  const sheet = ensureDeletedAssetsSheet_();
  const values = sheet.getDataRange().getValues();
  const entries = [];
  if (values.length <= 1) return entries;

  var i;
  for (i = 1; i < values.length; i++) {
    const id = String(values[i][0] || "").trim();
    if (!id) continue;
    entries.push({
      id: id,
      assetCode: String(values[i][1] || "").trim(),
      deletedAt: String(values[i][2] || "")
    });
  }
  return entries;
}

function readDeletedAssetIdMap_() {
  const map = {};
  const entries = readDeletedAssetEntries_();
  var i;
  for (i = 0; i < entries.length; i++) {
    map[entries[i].id] = true;
  }
  return map;
}

function readDeletedAssetIdList_() {
  const entries = readDeletedAssetEntries_();
  const ids = [];
  var i;
  for (i = 0; i < entries.length; i++) ids.push(entries[i].id);
  return ids;
}

function markAssetsDeleted_(deletedIds, assetsForCodes) {
  const ids = deletedIds || [];
  if (!ids.length) return;

  const existing = readDeletedAssetIdMap_();
  const sheet = ensureDeletedAssetsSheet_();
  const now = new Date().toISOString();
  const codeById = {};
  const live = readAssetsRaw_();
  var i;

  for (i = 0; i < live.length; i++) {
    const liveId = String(live[i].id || "").trim();
    if (liveId) codeById[liveId] = String(live[i].assetCode || "").trim();
  }

  const extras = assetsForCodes || [];
  for (i = 0; i < extras.length; i++) {
    const asset = extras[i] || {};
    const assetId = String(asset.id || "").trim();
    if (assetId && !codeById[assetId]) {
      codeById[assetId] = String(asset.assetCode || "").trim();
    }
  }

  for (i = 0; i < ids.length; i++) {
    const id = String(ids[i] || "").trim();
    if (!id || existing[id]) continue;
    sheet.appendRow([id, codeById[id] || "", now]);
    existing[id] = true;
  }
}

function readAssetsRaw_() {
  const sheet = ensureAssetsSheet_();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  return values.slice(1)
    .filter((row) => String(row[0] || "").trim())
    .map((row) => rowToAsset_(row));
}

function readAssets_() {
  const deleted = readDeletedAssetIdMap_();
  const assets = readAssetsRaw_();
  const kept = [];
  var i;
  for (i = 0; i < assets.length; i++) {
    const id = String(assets[i].id || "").trim();
    if (!id || deleted[id]) continue;
    kept.push(assets[i]);
  }
  return kept;
}

function writeAssets_(assets) {
  const deleted = readDeletedAssetIdMap_();
  const sheet = ensureAssetsSheet_();
  const rows = [];
  const list = assets || [];
  var i;
  for (i = 0; i < list.length; i++) {
    const asset = list[i] || {};
    const id = String(asset.id || "").trim();
    if (!id || deleted[id]) continue;
    rows.push(assetToRow_(asset));
  }
  const output = [ASSET_HEADERS].concat(rows);

  sheet.clearContents();

  if (output.length) {
    sheet.getRange(1, 1, output.length, ASSET_HEADERS.length).setValues(output);
  }
  SpreadsheetApp.flush();
}

function deleteAssetsById_(ids) {
  markAssetsDeleted_(ids);
  writeAssets_(readAssetsRaw_());
}

function assetJsonCell_(value) {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(Array.isArray(value) ? value : []);
  } catch (error) {
    return "[]";
  }
}

function assetToRow_(asset) {
  return [
    asset.id || "",
    asset.employeeId || "",
    asset.employeeName || "",
    asset.assetType || "",
    asset.deviceModel || "",
    asset.serialImei || "",
    asset.phoneNumber || "",
    asset.serviceProvider || "",
    asset.airtimeBalance || "",
    asset.airtimeDays != null && asset.airtimeDays !== ""
      ? String(asset.airtimeDays)
      : (asset.noOfDays != null && asset.noOfDays !== "" ? String(asset.noOfDays) : ""),
    asset.desktopSpecs || "",
    asset.status || "In use",
    asset.notes || "",
    asset.assetCode || "",
    asset.department || "",
    toSheetDate_(asset.purchaseDate),
    toSheetDate_(asset.warrantyExpiry),
    asset.vendor || "",
    asset.licenseSeats === 0 || asset.licenseSeats ? String(asset.licenseSeats) : "",
    asset.licenseKeyLast4 || "",
    assetJsonCell_(asset.history),
    assetJsonCell_(asset.handovers),
    asset.declarationGeneratedAt || "",
    asset.declarationSignedFileName || "",
    asset.declarationSignedDriveFileId || "",
    asset.declarationSignedDriveUrl || "",
    asset.declarationSignedUploadedAt || ""
  ];
}

function rowToAsset_(row) {
  return {
    id: String(row[0] || ""),
    employeeId: String(row[1] || ""),
    employeeName: String(row[2] || ""),
    assetType: String(row[3] || ""),
    deviceModel: String(row[4] || ""),
    serialImei: String(row[5] || ""),
    phoneNumber: String(row[6] || ""),
    serviceProvider: String(row[7] || ""),
    airtimeBalance: String(row[8] || ""),
    airtimeDays: String(row[9] == null ? "" : row[9]).trim(),
    airtimeValidUntil: "",
    desktopSpecs: String(row[10] || ""),
    status: String(row[11] || "In use"),
    notes: String(row[12] || ""),
    assetCode: String(row[13] || ""),
    department: String(row[14] || ""),
    purchaseDate: formatTicketDate_(row[15]),
    warrantyExpiry: formatTicketDate_(row[16]),
    vendor: String(row[17] || ""),
    licenseSeats: String(row[18] || ""),
    licenseKeyLast4: String(row[19] || ""),
    history: String(row[20] || "[]"),
    handovers: String(row[21] || "[]"),
    declarationGeneratedAt: String(row[22] || ""),
    declarationSignedFileName: String(row[23] || ""),
    declarationSignedDriveFileId: String(row[24] || ""),
    declarationSignedDriveUrl: String(row[25] || ""),
    declarationSignedUploadedAt: String(row[26] || "")
  };
}

function ensureConsumablesSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(CONSUMABLES_SHEET);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(CONSUMABLES_SHEET);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(CONSUMABLE_HEADERS);
  }

  return sheet;
}

function readConsumables_() {
  const sheet = ensureConsumablesSheet_();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  return values.slice(1)
    .filter((row) => String(row[0] || "").trim())
    .map((row) => rowToConsumable_(row));
}

function writeConsumables_(items) {
  const sheet = ensureConsumablesSheet_();
  const rows = items.map((item) => consumableToRow_(item));
  const output = [CONSUMABLE_HEADERS].concat(rows);

  sheet.clearContents();

  if (output.length) {
    sheet.getRange(1, 1, output.length, CONSUMABLE_HEADERS.length).setValues(output);
  }
}

function consumableToRow_(item) {
  return [
    item.id || "",
    item.itemCode || "",
    item.name || "",
    item.category || "",
    item.unit || "",
    item.reorderLevel === 0 || item.reorderLevel ? String(item.reorderLevel) : "",
    item.currentStock === 0 || item.currentStock ? String(item.currentStock) : "",
    item.vendor || "",
    item.notes || "",
    assetJsonCell_(item.movements),
    item.openingStock === 0 || item.openingStock ? String(item.openingStock) : "0"
  ];
}

function rowToConsumable_(row) {
  const item = {
    id: String(row[0] || ""),
    itemCode: String(row[1] || ""),
    name: String(row[2] || ""),
    category: String(row[3] || ""),
    unit: String(row[4] || ""),
    reorderLevel: String(row[5] || "0"),
    currentStock: String(row[6] || "0"),
    vendor: String(row[7] || ""),
    notes: String(row[8] || ""),
    movements: String(row[9] || "[]")
  };
  if (row.length > 10) {
    item.openingStock = String(row[10] || "0");
  }
  return item;
}

function ensureDocumentsSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(DOCUMENTS_SHEET);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(DOCUMENTS_SHEET);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(DOCUMENT_HEADERS);
  }

  return sheet;
}

function readDocuments_() {
  const sheet = ensureDocumentsSheet_();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  return values.slice(1)
    .filter((row) => String(row[0] || "").trim() && String(row[1] || "").trim())
    .map((row) => rowToDocument_(row));
}

function writeDocuments_(documents) {
  const sheet = ensureDocumentsSheet_();
  const rows = documents.map((document) => documentToRow_(document));
  const output = [DOCUMENT_HEADERS].concat(rows);

  sheet.clearContents();

  if (output.length) {
    sheet.getRange(1, 1, output.length, DOCUMENT_HEADERS.length).setValues(output);
  }
}

function documentToRow_(document) {
  return [
    document.id || "",
    document.title || "",
    document.category || "",
    document.description || "",
    document.fileName || "",
    document.mimeType || "",
    document.driveFileId || "",
    document.driveUrl || "",
    document.ownerUserId || "",
    document.ownerName || "",
    document.visibility || "restricted",
    document.sharedWith || "",
    document.uploadedAt || ""
  ];
}

function rowToDocument_(row) {
  return {
    id: String(row[0] || ""),
    title: String(row[1] || ""),
    category: String(row[2] || ""),
    description: String(row[3] || ""),
    fileName: String(row[4] || ""),
    mimeType: String(row[5] || ""),
    driveFileId: String(row[6] || ""),
    driveUrl: String(row[7] || ""),
    ownerUserId: String(row[8] || ""),
    ownerName: String(row[9] || ""),
    visibility: String(row[10] || "restricted"),
    sharedWith: String(row[11] || ""),
    uploadedAt: String(row[12] || "")
  };
}

function ensureProcurementSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(PROCUREMENT_SHEET);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(PROCUREMENT_SHEET);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(PROCUREMENT_HEADERS);
  }

  return sheet;
}

function parseQuotesJson_(value) {
  if (Array.isArray(value)) return value;
  const text = String(value || "").trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    Logger.log(error);
    return [];
  }
}

function readProcurement_() {
  const sheet = ensureProcurementSheet_();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  return values.slice(1)
    .filter((row) => String(row[0] || "").trim() && String(row[1] || "").trim())
    .map((row) => rowToProcurement_(row));
}

function writeProcurement_(items) {
  const sheet = ensureProcurementSheet_();
  const rows = (items || []).map((item) => procurementToRow_(item));
  const output = [PROCUREMENT_HEADERS].concat(rows);

  sheet.clearContents();

  if (output.length) {
    sheet.getRange(1, 1, output.length, PROCUREMENT_HEADERS.length).setValues(output);
  }
}

function procurementToRow_(item) {
  const quotes = Array.isArray(item.quotes) ? item.quotes : parseQuotesJson_(item.quotesJson || item.quotes);
  return [
    item.id || "",
    item.material || "",
    item.quantity || "",
    item.unit || "",
    item.requestedBy || "",
    item.status || "Requested",
    toSheetDate_(item.neededBy),
    item.remarks || "",
    JSON.stringify(quotes || []),
    item.updatedAt || ""
  ];
}

function rowToProcurement_(row) {
  return {
    id: String(row[0] || ""),
    material: String(row[1] || ""),
    quantity: String(row[2] || ""),
    unit: String(row[3] || ""),
    requestedBy: String(row[4] || ""),
    status: String(row[5] || "Requested"),
    neededBy: formatTicketDate_(row[6]),
    remarks: String(row[7] || ""),
    quotes: parseQuotesJson_(row[8]),
    updatedAt: String(row[9] || "")
  };
}

function userToRow_(user) {
  const rights = user.rights || {};
  return [
    user.id || "",
    user.name || "",
    user.username || user.name || "",
    user.email || "",
    user.password || "",
    user.active === false ? "No" : "Yes",
    rights.dashboard ? "Yes" : "No",
    rights.createTicket ? "Yes" : "No",
    rights.editTicket ? "Yes" : "No",
    rights.exportData ? "Yes" : "No",
    rights.syncSheet ? "Yes" : "No",
    rights.manageUsers ? "Yes" : "No",
    rights.viewAssets ? "Yes" : "No",
    rights.manageAssets ? "Yes" : "No",
    rights.viewDocuments ? "Yes" : "No",
    rights.manageDocuments ? "Yes" : "No",
    rights.deleteDocuments ? "Yes" : "No",
    rights.viewConsumables ? "Yes" : "No",
    rights.manageConsumables ? "Yes" : "No",
    rights.editConsumableHistory ? "Yes" : "No"
  ];
}

function rowToUser_(row) {
  const manageDocuments = isTruthy_(row[15]);
  const hasDeleteColumn = row.length > 16;
  const hasConsumableColumns = row.length > 17;
  const rights = {
    dashboard: isTruthy_(row[6]),
    createTicket: isTruthy_(row[7]),
    editTicket: isTruthy_(row[8]),
    exportData: isTruthy_(row[9]),
    syncSheet: isTruthy_(row[10]),
    manageUsers: isTruthy_(row[11]),
    viewAssets: isTruthy_(row[12]),
    manageAssets: isTruthy_(row[13]),
    viewDocuments: isTruthy_(row[14]),
    manageDocuments: manageDocuments,
    // Older sheets without the column keep prior Mgr Docs delete behavior.
    deleteDocuments: hasDeleteColumn ? isTruthy_(row[16]) : manageDocuments
  };
  if (hasConsumableColumns) {
    rights.viewConsumables = isTruthy_(row[17]);
    rights.manageConsumables = isTruthy_(row[18]);
    rights.editConsumableHistory = isTruthy_(row[19]);
  }
  return {
    id: String(row[0] || ""),
    name: String(row[1] || ""),
    username: String(row[2] || ""),
    email: String(row[3] || ""),
    password: String(row[4] || ""),
    active: isTruthy_(row[5]),
    rights: rights
  };
}

function isTruthy_(value) {
  return /^(yes|true|1)$/i.test(String(value || "").trim());
}

function buildColumnMap_(headers) {
  const normalizedHeaders = headers.map((header) => normalizeHeader_(header));
  const map = {};

  Object.keys(COLUMN_ALIASES).forEach((key) => {
    const aliases = COLUMN_ALIASES[key];
    const index = normalizedHeaders.findIndex((header) => aliases.includes(header));
    map[key] = index;
  });

  return map;
}

function normalizeHeader_(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function readCell_(row, index, fallbackIndex) {
  const resolvedIndex = index >= 0 ? index : fallbackIndex;
  return resolvedIndex >= 0 && resolvedIndex < row.length ? row[resolvedIndex] : "";
}

function rowToTicket_(row, columnMap, sheetRow) {
  const notes = String(readCell_(row, columnMap.notes, 9) || "").trim();
  const bhanuList = String(readCell_(row, columnMap.bhanuList, 10) || "").trim();
  const remarks = notes || (/^bhanu$/i.test(bhanuList) ? "" : bhanuList);
  const ticketId = String(readCell_(row, columnMap.ticketId, 12) || "").trim();
  const recurrence = normalizeRecurrenceValue_(readCell_(row, columnMap.recurrence, -1) || "");
  const recurrenceNext = formatTicketDate_(readCell_(row, columnMap.recurrenceNext, -1) || "");
  const recurrenceParentId = String(readCell_(row, columnMap.recurrenceParentId, -1) || "").trim();

  return {
    Task: readCell_(row, columnMap.task, 0) || "",
    Priority: readCell_(row, columnMap.priority, 1) || "",
    Owner: readCell_(row, columnMap.owner, 2) || "",
    "Raised By": readCell_(row, columnMap.raisedBy, 3) || "",
    Status: readCell_(row, columnMap.status, 4) || "",
    Type: readCell_(row, columnMap.type, 5) || "",
    "Start date": formatTicketDate_(readCell_(row, columnMap.startDate, 6)),
    "End date": formatTicketDate_(readCell_(row, columnMap.endDate, 7)),
    Milestone: formatTicketDate_(readCell_(row, columnMap.milestone, 8)),
    Notes: remarks,
    Remarks: remarks,
    "Bhanu List": bhanuList,
    parentSheetRow: Number(readCell_(row, columnMap.parentSheetRow, 11)) || 0,
    ticketId: ticketId,
    Recurrence: recurrence,
    RecurrenceNext: recurrenceNext,
    RecurrenceParentId: recurrenceParentId,
    "Outside Hours": normalizeOutsideHoursFlag_(readCell_(row, columnMap.outsideHours, -1) || ""),
    Company: normalizeCompany_(readCell_(row, columnMap.company, -1) || ""),
    Assignees: normalizeAssigneesValue_(
      readCell_(row, columnMap.assignees, -1) || readCell_(row, columnMap.owner, 2) || ""
    ),
    sheetRow: sheetRow
  };
}

function isPlaceholderDate_(value) {
  const text = String(value || "").trim().toLowerCase();
  return !text || text === "m/d/yyyy" || text === "mm/dd/yyyy" || text === "notes" || text === "task";
}

function formatTicketDate_(value) {
  if (!value || isPlaceholderDate_(value)) return "";
  if (Object.prototype.toString.call(value) === "[object Date]") {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(value).trim();
}

function formatTicketDateTime_(value) {
  if (!value) return "";
  if (Object.prototype.toString.call(value) === "[object Date]") {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
  }
  return String(value).trim();
}

var CLIENT_CLOSED_ON_CACHE_KEY_ = "clientClosedOnStampsV1";

function parseClientWallClock_(value) {
  var text = String(value || "").trim();
  var match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(text);
  if (!match) return null;
  var hh = Number(match[4]);
  var mm = Number(match[5]);
  var ss = Number(match[6] || 0);
  if (hh === 0 && mm === 0 && ss === 0) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), hh, mm, ss);
}

function readClientClosedOnStash_() {
  try {
    return JSON.parse(CacheService.getScriptCache().get(CLIENT_CLOSED_ON_CACHE_KEY_) || "{}") || {};
  } catch (error) {
    return {};
  }
}

function stashClientClosedOn_(taskKey, formatted) {
  if (!taskKey || !formatted) return;
  var map = readClientClosedOnStash_();
  map[taskKey] = formatted;
  var keys = Object.keys(map);
  if (keys.length > 200) {
    keys.slice(0, keys.length - 200).forEach(function (key) {
      delete map[key];
    });
  }
  try {
    CacheService.getScriptCache().put(CLIENT_CLOSED_ON_CACHE_KEY_, JSON.stringify(map), 21600);
  } catch (error) {
    Logger.log(error);
  }
}

function stashedClientClosedOn_(taskKey) {
  if (!taskKey) return null;
  return parseClientWallClock_(readClientClosedOnStash_()[taskKey]);
}

/**
 * Persist the browser's completion wall clock onto TaskAudit.Closed On.
 * Existing Closed On values are kept. Deferred audit reads the stash when the row is new.
 */
function rememberClientClosedOn_(taskName, owner, status, clientClosedOn) {
  if (!isCompletedStatus(status)) return "";
  var stamp = parseClientWallClock_(clientClosedOn) || new Date();
  var formatted = formatTicketDateTime_(stamp);
  var taskKey = buildTaskKey(taskName, owner);
  stashClientClosedOn_(taskKey, formatted);

  var auditSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("TaskAudit");
  if (!auditSheet) return formatted;
  var lastRow = auditSheet.getLastRow();
  if (lastRow < 2) return formatted;
  var keys = auditSheet.getRange(2, 1, lastRow, 1).getValues();
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i][0] || "").trim() !== taskKey) continue;
    var existing = auditSheet.getRange(i + 2, 5).getValue();
    if (existing) return formatTicketDateTime_(existing);
    auditSheet.getRange(i + 2, 5).setValue(stamp);
    invalidateScriptCacheKey_(TASK_AUDIT_CACHE_KEY_);
    return formatted;
  }
  return formatted;
}

function toSheetDate_(value) {
  if (!value) return "";
  // Noon avoids a spreadsheet-timezone shift that stores the previous calendar day.
  const key = calendarDayKey_(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (!iso) return value;
  return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 12, 0, 0);
}

function buildResponse_(payload, e) {
  try {
    const safePayload = payload && typeof payload === "object"
      ? payload
      : { ok: false, error: "Empty response payload." };
    const callback = e && e.parameter && e.parameter.callback;
    const body = JSON.stringify(safePayload);

    if (callback) {
      return ContentService
        .createTextOutput(String(callback) + "(" + body + ");")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    return ContentService
      .createTextOutput(body)
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    // Never let response encoding throw an uncaught exception (Google HTML error page).
    const fallback = JSON.stringify({
      ok: false,
      error: "Response encoding failed: " + String(error && error.message || error)
    });
    return ContentService
      .createTextOutput(fallback)
      .setMimeType(ContentService.MimeType.JSON);
  }
}


/* =====================================================
   SHEET TRIGGERS
===================================================== */

function onEdit(e) {
  if (!e) return;

  const sheet = e.source.getActiveSheet();
  const sheetName = sheet.getName();
  const row = e.range.getRow();

  if (row === 1) return;

  if (sheetName === "Tasks") {
    updateHiddenTaskAudit();
    syncProjectsWithTasks();
    sendPendingTaskEmails();
    return;
  }

  if (sheetName === "Projects") {
    updateTasksFromProjects(e);
    updateHiddenTaskAudit();
    syncProjectsWithTasks();
    return;
  }
}


function onChange(e) {
  if (!e) return;

  if (
    e.changeType === "REMOVE_ROW" ||
    e.changeType === "INSERT_ROW" ||
    e.changeType === "EDIT"
  ) {
    updateHiddenTaskAudit();
    syncProjectsWithTasks();
  }
}


/* =====================================================
   HIDDEN AUDIT SHEET
   No extra columns required in Tasks sheet
===================================================== */

function updateHiddenTaskAudit() {

  const TASK_SHEET = "Tasks";
  const AUDIT_SHEET = "TaskAudit";

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const taskSheet = ss.getSheetByName(TASK_SHEET);

  if (!taskSheet) return;

  let auditSheet = ss.getSheetByName(AUDIT_SHEET);

  if (!auditSheet) {
    auditSheet = ss.insertSheet(AUDIT_SHEET);
    auditSheet.hideSheet();
    auditSheet.getRange(1, 1, 1, 7).setValues([[
      "Task Key",
      "Task",
      "Created On",
      "Last Updated",
      "Closed On",
      "Last Status",
      "Last Signature"
    ]]);
  }

  const taskData = taskSheet.getDataRange().getValues();
  if (taskData.length <= 1) return;

  const headers = taskData[0];

  const taskCol = headers.indexOf("Task");
  const priorityCol = headers.indexOf("Priority");
  const ownerCol = headers.indexOf("Owner");
  const raisedByCol = headers.indexOf("Raised By");
  const statusCol = headers.indexOf("Status");
  const typeCol = headers.indexOf("Type");
  const startDateCol = headers.indexOf("Start date");
  const endDateCol = headers.indexOf("End date");
  const notesCol = headers.indexOf("Notes");

  if (
    taskCol === -1 ||
    ownerCol === -1 ||
    statusCol === -1 ||
    typeCol === -1
  ) {
    throw new Error("Missing required columns in Tasks sheet: Task, Owner, Status, Type.");
  }

  const auditData = auditSheet.getDataRange().getValues();
  const auditMap = {};

  for (let i = 1; i < auditData.length; i++) {
    const key = String(auditData[i][0] || "").trim();

    if (key) {
      auditMap[key] = {
        rowNumber: i + 1,
        task: auditData[i][1],
        createdOn: auditData[i][2],
        lastUpdated: auditData[i][3],
        closedOn: auditData[i][4],
        lastStatus: auditData[i][5],
        lastSignature: auditData[i][6]
      };
    }
  }

  const now = new Date();
  const newAuditRows = [];

  for (let i = 1; i < taskData.length; i++) {
    const row = taskData[i];

    const taskName = row[taskCol];
    if (!taskName) continue;

    const owner = ownerCol >= 0 ? row[ownerCol] : "";
    const status = statusCol >= 0 ? row[statusCol] : "";

    const taskKey = buildTaskKey(taskName, owner);
    const signature = buildTaskSignature(row, {
      taskCol,
      priorityCol,
      ownerCol,
      raisedByCol,
      statusCol,
      typeCol,
      startDateCol,
      endDateCol,
      notesCol
    });

    const completed = isCompletedStatus(status);

    if (!auditMap[taskKey]) {
      const stashedClosedOn = stashedClientClosedOn_(taskKey);
      const closedOn = completed ? (stashedClosedOn || now) : "";

      newAuditRows.push([
        taskKey,
        taskName,
        now,
        now,
        closedOn,
        status,
        signature
      ]);
    } else {
      const audit = auditMap[taskKey];

      let closedOnValue = audit.closedOn;

      if (completed && !closedOnValue) {
        closedOnValue = stashedClientClosedOn_(taskKey) || now;
      }

      if (!completed) {
        closedOnValue = "";
      }

      if (String(audit.lastSignature || "") !== String(signature || "")) {
        auditSheet.getRange(audit.rowNumber, 4).setValue(now);
      }

      auditSheet.getRange(audit.rowNumber, 2).setValue(taskName);
      auditSheet.getRange(audit.rowNumber, 5).setValue(closedOnValue);
      auditSheet.getRange(audit.rowNumber, 6).setValue(status);
      auditSheet.getRange(audit.rowNumber, 7).setValue(signature);
    }
  }

  if (newAuditRows.length > 0) {
    const startRow = auditSheet.getLastRow() + 1;
    auditSheet
      .getRange(startRow, 1, newAuditRows.length, 7)
      .setValues(newAuditRows);
  }

  auditSheet.hideSheet();
  invalidateScriptCacheKey_(TASK_AUDIT_CACHE_KEY_);
}


function isProjectType_(typeValue) {
  const value = String(typeValue || "").trim();
  if (!value) return false;

  const lower = value.toLowerCase();
  if (lower.indexOf("daily") !== -1) return false;

  // Projects sheet / long-term project types (presentation). Approval still uses isExactProjectType_ (SAP/Infra only).
  return lower === "sap" || lower === "infra" || lower === "mom";
}

function isPlaceholderTaskRow_(taskName) {
  const task = String(taskName || "").trim().toLowerCase();
  return !task || task === "task" || task === "name" || task === "notes" || task === "untitled";
}

function summarizeTaskTypes_(taskSheet) {
  const data = taskSheet.getDataRange().getValues();
  if (data.length <= 1) return {};

  const columnMap = buildColumnMap_(data[0]);
  const typeCol = resolveColumnIndex_(columnMap, "type");
  const counts = {};

  for (let i = 1; i < data.length; i++) {
    const type = String(readCell_(data[i], typeCol, 5) || "").trim() || "(blank)";
    counts[type] = (counts[type] || 0) + 1;
  }

  return counts;
}

function formatTaskTypeSummary_(counts) {
  return Object.keys(counts)
    .sort((a, b) => counts[b] - counts[a])
    .slice(0, 6)
    .map((type) => `${type}: ${counts[type]}`)
    .join(", ");
}


function buildTaskKey(taskName, owner) {
  return String(taskName || "").trim() + "||" + String(owner || "").trim();
}


function buildTaskSignature(row, cols) {
  return [
    row[cols.taskCol],
    cols.priorityCol >= 0 ? row[cols.priorityCol] : "",
    cols.ownerCol >= 0 ? row[cols.ownerCol] : "",
    cols.raisedByCol >= 0 ? row[cols.raisedByCol] : "",
    cols.statusCol >= 0 ? row[cols.statusCol] : "",
    cols.typeCol >= 0 ? row[cols.typeCol] : "",
    cols.startDateCol >= 0 ? formatDateValue(row[cols.startDateCol]) : "",
    cols.endDateCol >= 0 ? formatDateValue(row[cols.endDateCol]) : "",
    cols.notesCol >= 0 ? row[cols.notesCol] : ""
  ].join("||");
}


/* =====================================================
   TASKS TO PROJECTS SYNC
   Only SAP, Infra, and MOM appear in Projects
===================================================== */

function syncProjectsWithTasks() {

  const TASK_SHEET = "Tasks";
  const PROJECT_SHEET = "Projects";

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const taskSheet = ss.getSheetByName(TASK_SHEET);
  const projectSheet = ss.getSheetByName(PROJECT_SHEET);

  if (!taskSheet || !projectSheet) return 0;

  const lastRow = taskSheet.getLastRow();
  const lastCol = taskSheet.getLastColumn();
  if (lastRow <= 1 || lastCol < 1) return 0;

  const taskData = taskSheet.getRange(1, 1, lastRow, lastCol).getValues();
  const taskHeaders = taskData[0];
  const columnMap = buildColumnMap_(taskHeaders);
  const taskCol = resolveColumnIndex_(columnMap, "task");
  const typeCol = resolveColumnIndex_(columnMap, "type");

  if (taskCol < 0 || typeCol < 0) {
    throw new Error('Missing "Task" or "Type" column in Tasks sheet.');
  }

  const projectRows = [];

  for (let i = 1; i < taskData.length; i++) {
    const row = taskData[i];
    const taskName = String(readCell_(row, taskCol, 0) || "").trim();
    const typeValue = String(readCell_(row, typeCol, 5) || "").trim();

    if (isPlaceholderTaskRow_(taskName)) continue;
    if (!isProjectType_(typeValue)) continue;

    const normalizedRow = row.slice(0, lastCol);
    while (normalizedRow.length < lastCol) normalizedRow.push("");
    projectRows.push(normalizedRow);
  }

  writeProjectSheet_(projectSheet, taskData[0].slice(0, lastCol), projectRows, lastCol);

  return projectRows.length;
}

function writeProjectSheet_(projectSheet, headers, projectRows, lastCol) {
  const filter = projectSheet.getFilter();
  if (filter) filter.remove();

  while (headers.length < lastCol) headers.push("");
  const headerRow = [headers.slice(0, lastCol)];

  projectSheet.clearContents();
  projectSheet.getRange(1, 1, 1, lastCol).setValues(headerRow).setFontWeight("bold");

  if (projectRows.length > 0) {
    const neededRows = projectRows.length + 1;
    if (projectSheet.getMaxRows() < neededRows) {
      projectSheet.insertRowsAfter(projectSheet.getMaxRows(), neededRows - projectSheet.getMaxRows());
    }
    projectSheet.getRange(2, 1, projectRows.length, lastCol).setValues(projectRows);
  }

  trimProjectSheetRows_(projectSheet, projectRows.length, lastCol);
  projectSheet.setFrozenRows(1);
}

function trimProjectSheetRows_(projectSheet, dataRowCount) {
  const keepRows = Math.max(1, dataRowCount + 1);
  const maxRows = projectSheet.getMaxRows();

  if (maxRows > keepRows) {
    projectSheet.deleteRows(keepRows + 1, maxRows - keepRows);
  }
}

function refreshProjectsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const taskSheet = ss.getSheetByName("Tasks");
  const count = syncProjectsWithTasks();
  let message = "";

  if (count > 0) {
    message = `Synced ${count} long-term project${count === 1 ? "" : "s"} (Type = SAP, Infra, or MOM). Daily tasks excluded.`;
  } else if (taskSheet) {
    const summary = formatTaskTypeSummary_(summarizeTaskTypes_(taskSheet));
    message = summary
      ? `No SAP/Infra/MOM projects found. Tasks types: ${summary}. Change long-term work to Type SAP, Infra, or MOM.`
      : "No SAP, Infra, or MOM tasks found in Tasks. Set Type to SAP, Infra, or MOM on long-term work.";
  } else {
    message = "Tasks sheet not found.";
  }

  SpreadsheetApp.getActiveSpreadsheet().toast(message, "Tarmal IT", 10);
}

function clearProjectsFilter() {
  const projectSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Projects");
  if (!projectSheet) return;
  const filter = projectSheet.getFilter();
  if (filter) filter.remove();
  SpreadsheetApp.getActiveSpreadsheet().toast("Projects filter removed.", "Tarmal IT", 4);
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Tarmal IT")
    .addItem("Refresh Projects (SAP, Infra & MOM)", "refreshProjectsSheet")
    .addItem("Clear Projects filter", "clearProjectsFilter")
    .addItem("Send pending approval emails", "sendPendingCompletionApprovalEmailsManual")
    .addItem("Test approval email", "testCompletionApprovalEmail")
    .addItem("Setup recurring tasks trigger", "setupRecurringTicketsTrigger")
    .addItem("Run recurring tasks now", "processRecurringTickets")
    .addItem("Setup milestone rollover trigger", "setupMilestoneRolloverTrigger")
    .addItem("Run milestone rollover now", "processOpenMilestoneRollover")
    .addItem("Restore milestones from MilestoneRestore sheet", "restoreMilestonesFromRestoreSheet")
    .addToUi();
}


/* =====================================================
   PROJECTS TO TASKS SYNC
   Notes and Type changed in Projects update Tasks
===================================================== */

function updateTasksFromProjects(e) {

  const TASK_SHEET = "Tasks";
  const PROJECT_SHEET = "Projects";

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const taskSheet = ss.getSheetByName(TASK_SHEET);
  const projectSheet = ss.getSheetByName(PROJECT_SHEET);

  if (!taskSheet || !projectSheet) return;

  const editedRow = e.range.getRow();
  const editedCol = e.range.getColumn();

  if (editedRow === 1) return;

  const projectHeaders = projectSheet
    .getRange(1, 1, 1, projectSheet.getLastColumn())
    .getValues()[0];

  const taskHeaders = taskSheet
    .getRange(1, 1, 1, taskSheet.getLastColumn())
    .getValues()[0];

  const taskColProject = projectHeaders.indexOf("Task") + 1;
  const taskColTask = taskHeaders.indexOf("Task") + 1;

  if (taskColProject === 0 || taskColTask === 0) {
    throw new Error("Task column not found.");
  }

  const projectTaskName = projectSheet
    .getRange(editedRow, taskColProject)
    .getValue();

  if (!projectTaskName) return;

  const editedHeader = projectHeaders[editedCol - 1];

  const matchingTaskCol = taskHeaders.indexOf(editedHeader) + 1;

  if (matchingTaskCol === 0) return;

  const newValue = e.range.getValue();

  const taskData = taskSheet.getDataRange().getValues();

  for (let i = 1; i < taskData.length; i++) {

    if (
      String(taskData[i][taskColTask - 1]).trim() ===
      String(projectTaskName).trim()
    ) {
      taskSheet
        .getRange(i + 1, matchingTaskCol)
        .setValue(newValue);

      break;
    }
  }
}

/* =====================================================
   NEW TASK ASSIGNED EMAIL
===================================================== */

function hasPendingTaskEmailRows_(taskSheet) {
  const lastRow = taskSheet.getLastRow();
  const lastCol = taskSheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return false;

  const headers = taskSheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const taskCol = headers.indexOf("Task");
  const ownerCol = headers.indexOf("Owner");
  const emailSentCol = headers.indexOf("Email Sent");
  if (taskCol === -1 || ownerCol === -1 || emailSentCol === -1) return false;

  const taskValues = taskSheet.getRange(2, taskCol + 1, lastRow - 1, 1).getValues();
  const ownerValues = taskSheet.getRange(2, ownerCol + 1, lastRow - 1, 1).getValues();
  const sentValues = taskSheet.getRange(2, emailSentCol + 1, lastRow - 1, 1).getValues();

  for (let i = 0; i < sentValues.length; i++) {
    const hasIdentity = String(taskValues[i][0] || "").trim() && String(ownerValues[i][0] || "").trim();
    // Only blank flags count as pending; rows already flagged (Yes / "No email
    // found" / error text) must not trigger a full scan on every request.
    if (hasIdentity && !String(sentValues[i][0] || "").trim()) return true;
  }
  return false;
}

function sendPendingTaskEmails() {

  const TASK_SHEET = "Tasks";
  const USER_MASTER_SHEET = "UserMaster";

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const taskSheet = ss.getSheetByName(TASK_SHEET);
  const userSheet = ss.getSheetByName(USER_MASTER_SHEET);

  if (!taskSheet || !userSheet) return;

  // Fast exit: skip the full-sheet scan when no row is awaiting an email.
  if (!hasPendingTaskEmailRows_(taskSheet)) return;

  const taskData = taskSheet.getDataRange().getValues();
  const userData = userSheet.getDataRange().getValues();

  if (taskData.length <= 1 || userData.length <= 1) return;

  const taskHeaders = taskData[0];
  const userHeaders = userData[0];

  const taskCol = taskHeaders.indexOf("Task");
  const ownerCol = taskHeaders.indexOf("Owner");
  const statusCol = taskHeaders.indexOf("Status");
  const typeCol = taskHeaders.indexOf("Type");
  const startDateCol = taskHeaders.indexOf("Start date");
  const endDateCol = taskHeaders.indexOf("End date");
  const notesCol = taskHeaders.indexOf("Notes");
  const emailSentCol = taskHeaders.indexOf("Email Sent");

  const userNameCol = userHeaders.indexOf("User");
  const userEmailCol = userHeaders.indexOf("Email");

  if (
    taskCol === -1 ||
    ownerCol === -1 ||
    emailSentCol === -1 ||
    userNameCol === -1 ||
    userEmailCol === -1
  ) {
    throw new Error(
      "Missing required column. Please check Task, Owner, Email Sent in Tasks and User, Email in UserMaster."
    );
  }

  const userEmailMap = {};

  for (let i = 1; i < userData.length; i++) {
    const userName = String(userData[i][userNameCol]).trim();
    const email = String(userData[i][userEmailCol]).trim();

    if (userName && email) {
      userEmailMap[userName] = email;
    }
  }

  for (let i = 1; i < taskData.length; i++) {

    const row = taskData[i];

    const taskName = row[taskCol];
    const owner = String(row[ownerCol]).trim();
    const typeValue = typeCol >= 0 ? String(row[typeCol]).trim() : "";
    const emailSent = String(row[emailSentCol]).trim();

    if (!taskName || !owner) continue;

    if (emailSent === "Yes") continue;

    const recipientEmail = userEmailMap[owner];

    if (!recipientEmail) {
      taskSheet
        .getRange(i + 1, emailSentCol + 1)
        .setValue("No email found");

      continue;
    }

    const status = statusCol >= 0 ? row[statusCol] : "";
    const startDate = startDateCol >= 0 ? row[startDateCol] : "";
    const endDate = endDateCol >= 0 ? row[endDateCol] : "";
    const notes = notesCol >= 0 ? row[notesCol] : "";

    const formattedStartDate = formatDateValue(startDate);
    const formattedEndDate = formatDateValue(endDate);

    const subject = "New Task Assigned | " + taskName;

    const plainBody =
      "Hi " + owner + ",\n\n" +
      "A new task has been assigned to you.\n\n" +
      "Task: " + taskName + "\n" +
      "Type: " + typeValue + "\n" +
      "Status: " + (status || "") + "\n" +
      "Start Date: " + formattedStartDate + "\n" +
      "End Date: " + formattedEndDate + "\n" +
      "Notes: " + (notes || "") + "\n\n" +
      "Please review the task and update the progress accordingly.\n\n" +
      "This is an automated notification from the Task Management System.";

    const htmlBody = `
      <div style="margin:0; padding:24px; background:#eef2f7; font-family:Arial, sans-serif;">
        <div style="max-width:580px; margin:0 auto; background:#ffffff; border:1px solid #d9e1e7; border-radius:14px; overflow:hidden; box-shadow:0 4px 14px rgba(0,0,0,0.10);">
          
          <div style="background:#1f4e78; color:#ffffff; padding:20px 24px;">
            <div style="font-size:20px; font-weight:bold;">New Task Assigned</div>
            <div style="font-size:12px; margin-top:5px; opacity:0.9;">Task Management System</div>
          </div>
          
          <div style="padding:24px; color:#333333; font-size:14px; line-height:1.6;">
            <p style="margin:0 0 12px 0;">Hi <strong>${escapeHtml(owner)}</strong>,</p>
            
            <p style="margin:0 0 18px 0;">
              A new task has been assigned to you. Please review the details below:
            </p>

            <table style="width:100%; border-collapse:collapse; font-size:14px;">
              <tr>
                <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc; width:35%;"><strong>Task</strong></td>
                <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(taskName)}</td>
              </tr>
              <tr>
                <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Type</strong></td>
                <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(typeValue)}</td>
              </tr>
              <tr>
                <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Status</strong></td>
                <td style="padding:11px; border:1px solid #e5e7eb;">${getStatusBadge(status)}</td>
              </tr>
              <tr>
                <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Start Date</strong></td>
                <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(formattedStartDate)}</td>
              </tr>
              <tr>
                <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>End Date</strong></td>
                <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(formattedEndDate)}</td>
              </tr>
              <tr>
                <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Notes</strong></td>
                <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(notes || "")}</td>
              </tr>
            </table>

            <p style="margin:18px 0 0 0;">
              Please update the task progress once reviewed.
            </p>

            <div style="margin-top:20px; padding:12px; background:#f8fafc; border-left:4px solid #1f4e78; font-size:12px; color:#555555;">
              This is an automated notification from the Task Management System.
            </div>
          </div>
        </div>
      </div>
    `;

    MailApp.sendEmail({
      to: recipientEmail,
      subject: subject,
      body: plainBody,
      htmlBody: htmlBody
    });

    taskSheet
      .getRange(i + 1, emailSentCol + 1)
      .setValue("Yes");
  }
}


/* =====================================================
   OPEN TASK SUMMARY EMAIL TO EACH OWNER
===================================================== */

function sendPendingTaskListEmails() {

  const TASK_SHEET = "Tasks";
  const USER_MASTER_SHEET = "UserMaster";

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const taskSheet = ss.getSheetByName(TASK_SHEET);
  const userSheet = ss.getSheetByName(USER_MASTER_SHEET);

  if (!taskSheet || !userSheet) return;

  const taskData = taskSheet.getDataRange().getValues();
  const userData = userSheet.getDataRange().getValues();

  if (taskData.length <= 1 || userData.length <= 1) return;

  const taskHeaders = taskData[0];
  const userHeaders = userData[0];

  const taskCol = taskHeaders.indexOf("Task");
  const priorityCol = taskHeaders.indexOf("Priority");
  const ownerCol = taskHeaders.indexOf("Owner");
  const raisedByCol = taskHeaders.indexOf("Raised By");
  const statusCol = taskHeaders.indexOf("Status");
  const typeCol = taskHeaders.indexOf("Type");
  const endDateCol = taskHeaders.indexOf("End date");
  const notesCol = taskHeaders.indexOf("Notes");

  const userNameCol = userHeaders.indexOf("User");
  const userEmailCol = userHeaders.indexOf("Email");

  if (
    taskCol === -1 ||
    ownerCol === -1 ||
    statusCol === -1 ||
    userNameCol === -1 ||
    userEmailCol === -1
  ) {
    throw new Error(
      "Missing required columns. Please check Task, Owner, Status in Tasks and User, Email in UserMaster."
    );
  }

  const userEmailMap = {};

  for (let i = 1; i < userData.length; i++) {
    const userName = String(userData[i][userNameCol]).trim();
    const email = String(userData[i][userEmailCol]).trim();

    if (userName && email) {
      userEmailMap[userName] = email;
    }
  }

  const ownerTasks = {};

  for (let i = 1; i < taskData.length; i++) {
    const row = taskData[i];

    const taskName = row[taskCol];
    const owner = String(row[ownerCol]).trim();
    const status = String(row[statusCol]).trim();

    if (!taskName || !owner) continue;

    if (isCompletedStatus(status)) continue;

    if (!ownerTasks[owner]) {
      ownerTasks[owner] = [];
    }

    ownerTasks[owner].push({
      task: taskName,
      priority: priorityCol >= 0 ? row[priorityCol] : "",
      status: status,
      type: typeCol >= 0 ? row[typeCol] : "",
      endDate: endDateCol >= 0 ? row[endDateCol] : "",
      notes: notesCol >= 0 ? row[notesCol] : ""
    });
  }

  for (const owner in ownerTasks) {

    const recipientEmail = userEmailMap[owner];
    if (!recipientEmail) continue;

    const tasks = ownerTasks[owner];
    const subject = "Open Task Summary | " + owner;

    let taskRowsHtml = "";

    tasks.forEach(function(task, index) {
      taskRowsHtml += `
        <tr>
          <td style="padding:12px; border-bottom:1px solid #e5e7eb;">${index + 1}</td>
          <td style="padding:12px; border-bottom:1px solid #e5e7eb;"><strong>${escapeHtml(task.task)}</strong></td>
          <td style="padding:12px; border-bottom:1px solid #e5e7eb;">${getPriorityBadge(task.priority)}</td>
          <td style="padding:12px; border-bottom:1px solid #e5e7eb;">${getStatusBadge(task.status)}</td>
          <td style="padding:12px; border-bottom:1px solid #e5e7eb;">${escapeHtml(task.type)}</td>
          <td style="padding:12px; border-bottom:1px solid #e5e7eb;">${escapeHtml(formatDateValue(task.endDate))}</td>
        </tr>
      `;
    });

    const htmlBody = `
      <div style="margin:0; padding:26px; background:#eef2f7; font-family:Arial, sans-serif;">
        <div style="max-width:900px; margin:0 auto; background:#ffffff; border-radius:16px; overflow:hidden; border:1px solid #e5e7eb;">
          <div style="background:#1f4e78; color:#ffffff; padding:24px 28px;">
            <div style="font-size:24px; font-weight:bold;">Open Task Summary</div>
          </div>

          <div style="padding:24px 28px;">
            <p>Hi <strong>${escapeHtml(owner)}</strong>,</p>
            <p>Please review your current open task list below.</p>

            <p><strong>Total Open Tasks:</strong> ${tasks.length}</p>

            <table style="width:100%; border-collapse:collapse; font-size:13px; border:1px solid #e5e7eb;">
              <thead>
                <tr style="background:#f9fafb;">
                  <th style="text-align:left; padding:12px;">#</th>
                  <th style="text-align:left; padding:12px;">Task</th>
                  <th style="text-align:left; padding:12px;">Priority</th>
                  <th style="text-align:left; padding:12px;">Status</th>
                  <th style="text-align:left; padding:12px;">Type</th>
                  <th style="text-align:left; padding:12px;">Due Date</th>
                </tr>
              </thead>
              <tbody>
                ${taskRowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const plainBody =
      "Hi " + owner + ",\n\n" +
      "Please find your open task list below.\n\n" +
      "Total Open Tasks: " + tasks.length;

    MailApp.sendEmail({
      to: recipientEmail,
      subject: subject,
      body: plainBody,
      htmlBody: htmlBody
    });
  }
}


/* =====================================================
   DAILY IT DEPARTMENT REPORT
   Sends to UserMaster Report column
===================================================== */

function sendDailyITDepartmentReport() {

  updateHiddenTaskAudit();

  const TASK_SHEET = "Tasks";
  const USER_MASTER_SHEET = "UserMaster";
  const AUDIT_SHEET = "TaskAudit";

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const taskSheet = ss.getSheetByName(TASK_SHEET);
  const userSheet = ss.getSheetByName(USER_MASTER_SHEET);
  const auditSheet = ss.getSheetByName(AUDIT_SHEET);

  if (!taskSheet || !userSheet || !auditSheet) return;

  const taskData = taskSheet.getDataRange().getValues();
  const userData = userSheet.getDataRange().getValues();
  const auditData = auditSheet.getDataRange().getValues();

  if (taskData.length <= 1 || userData.length <= 1 || auditData.length <= 1) return;

  const taskHeaders = taskData[0];
  const userHeaders = userData[0];

  const taskCol = taskHeaders.indexOf("Task");
  const priorityCol = taskHeaders.indexOf("Priority");
  const ownerCol = taskHeaders.indexOf("Owner");
  const raisedByCol = taskHeaders.indexOf("Raised By");
  const statusCol = taskHeaders.indexOf("Status");
  const typeCol = taskHeaders.indexOf("Type");
  const endDateCol = taskHeaders.indexOf("End date");
  const notesCol = taskHeaders.indexOf("Notes");

  const reportCol = userHeaders.indexOf("Report");

  if (
    taskCol === -1 ||
    ownerCol === -1 ||
    statusCol === -1 ||
    typeCol === -1 ||
    reportCol === -1
  ) {
    throw new Error("Missing required columns. Check Tasks columns and UserMaster Report column.");
  }

  const reportEmails = [];

  for (let i = 1; i < userData.length; i++) {
    const emails = String(userData[i][reportCol] || "").trim();

    if (emails) {
      emails.split(/[;,]/).forEach(function(email) {
        const cleanEmail = email.trim();

        if (cleanEmail && reportEmails.indexOf(cleanEmail) === -1) {
          reportEmails.push(cleanEmail);
        }
      });
    }
  }

  if (reportEmails.length === 0) return;

  const auditMap = {};

  for (let i = 1; i < auditData.length; i++) {
    const key = String(auditData[i][0] || "").trim();

    if (key) {
      auditMap[key] = {
        createdOn: auditData[i][2],
        lastUpdated: auditData[i][3],
        closedOn: auditData[i][4]
      };
    }
  }

  const today = new Date();

  const createdToday = [];
  const closedToday = [];
  const updatedToday = [];

  for (let i = 1; i < taskData.length; i++) {
    const row = taskData[i];

    const taskName = row[taskCol];
    if (!taskName) continue;

    const owner = row[ownerCol];
    const status = String(row[statusCol] || "").trim();

    const taskKey = buildTaskKey(taskName, owner);
    const audit = auditMap[taskKey];

    if (!audit) continue;

    const completed = isCompletedStatus(status);

    const createdTodayFlag = isSameDate(audit.createdOn, today);
    const closedTodayFlag = isSameDate(audit.closedOn, today);
    const updatedTodayFlag = isSameDate(audit.lastUpdated, today);

    const taskObject = {
      task: row[taskCol],
      priority: priorityCol >= 0 ? row[priorityCol] : "",
      owner: row[ownerCol],
      raisedBy: raisedByCol >= 0 ? row[raisedByCol] : "",
      status: row[statusCol],
      type: row[typeCol],
      endDate: endDateCol >= 0 ? row[endDateCol] : "",
      notes: notesCol >= 0 ? row[notesCol] : ""
    };

    if (createdTodayFlag) {
      createdToday.push(taskObject);
    }

    if (closedTodayFlag) {
      closedToday.push(taskObject);
    }

    if (updatedTodayFlag && (!completed || closedTodayFlag)) {
      if (!createdTodayFlag && !closedTodayFlag) {
        updatedToday.push(taskObject);
      }
    }
  }

  const subject =
    "Daily IT Department Task Report | " +
    Utilities.formatDate(today, Session.getScriptTimeZone(), "dd-MMM-yyyy");

  const htmlBody = `
    <div style="font-family:Arial, sans-serif; background:#f3f6f9; padding:24px;">
      <div style="max-width:1100px; margin:0 auto; background:#ffffff; border-radius:14px; overflow:hidden; border:1px solid #d9e1e7;">
        
        <div style="background:#244236; color:#ffffff; padding:20px 24px;">
          <div style="font-size:22px; font-weight:bold;">Daily IT Department Task Report</div>
          <div style="font-size:13px; margin-top:5px;">
            ${Utilities.formatDate(today, Session.getScriptTimeZone(), "dd-MMM-yyyy")}
          </div>
        </div>

        <div style="padding:24px;">
          ${buildReportSection("Tasks Created Today", createdToday)}
          ${buildReportSection("Tasks Closed Today", closedToday)}
          ${buildReportSection("Other Previous Tasks Updated Today", updatedToday)}
        </div>

      </div>
    </div>
  `;

  const plainBody =
    "Daily IT Department Task Report\n\n" +
    "Tasks Created Today: " + createdToday.length + "\n" +
    "Tasks Closed Today: " + closedToday.length + "\n" +
    "Other Previous Tasks Updated Today: " + updatedToday.length;

  MailApp.sendEmail({
    to: reportEmails.join(","),
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody
  });
}


/* =====================================================
   CREATE DAILY REPORT TRIGGER
   Run manually once only
===================================================== */

function createDailyITReportTrigger() {

  ScriptApp.newTrigger("sendDailyITDepartmentReport")
    .timeBased()
    .everyDays(1)
    .atHour(18)
    .create();
}


/* =====================================================
   HELPER FUNCTIONS
===================================================== */

function buildReportSection(title, tasks) {

  let rows = "";

  if (tasks.length === 0) {
    rows = `
      <tr>
        <td colspan="9" style="padding:12px; border:1px solid #e5e7eb; color:#6b7280;">
          No records found.
        </td>
      </tr>
    `;
  } else {
    tasks.forEach(function(task, index) {
      rows += `
        <tr>
          <td style="padding:10px; border:1px solid #e5e7eb;">${index + 1}</td>
          <td style="padding:10px; border:1px solid #e5e7eb;"><strong>${escapeHtml(task.task)}</strong></td>
          <td style="padding:10px; border:1px solid #e5e7eb;">${escapeHtml(task.priority)}</td>
          <td style="padding:10px; border:1px solid #e5e7eb;">${escapeHtml(task.owner)}</td>
          <td style="padding:10px; border:1px solid #e5e7eb;">${escapeHtml(task.raisedBy)}</td>
          <td style="padding:10px; border:1px solid #e5e7eb;">${escapeHtml(task.status)}</td>
          <td style="padding:10px; border:1px solid #e5e7eb;">${escapeHtml(task.type)}</td>
          <td style="padding:10px; border:1px solid #e5e7eb;">${escapeHtml(formatDateValue(task.endDate))}</td>
          <td style="padding:10px; border:1px solid #e5e7eb;">${escapeHtml(task.notes)}</td>
        </tr>
      `;
    });
  }

  return `
    <h3 style="margin:22px 0 10px 0; color:#244236;">
      ${title} (${tasks.length})
    </h3>

    <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:20px;">
      <thead>
        <tr style="background:#eef2f7;">
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">#</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">Task</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">Priority</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">Owner</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">Raised By</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">Status</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">Type</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">End Date</th>
          <th style="padding:10px; border:1px solid #e5e7eb; text-align:left;">Notes</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
}


const PENDING_APPROVAL_STATUS = "Pending Approval";

function isPendingApprovalStatus_(status) {
  const value = String(status || "").trim().toLowerCase();
  return value === "pending approval";
}

function normalizeUserMasterKey_(name) {
  return String(name || "").trim().toLowerCase();
}

function namesMatchUserMaster_(a, b) {
  const left = String(a || "").trim().toLowerCase();
  const right = String(b || "").trim().toLowerCase();
  if (!left || !right) return false;
  if (left === right) return true;
  const leftFirst = left.split(/\s+/)[0];
  const rightFirst = right.split(/\s+/)[0];
  return leftFirst === right || rightFirst === left
    || left.indexOf(right + " ") === 0
    || right.indexOf(left + " ") === 0;
}

function actorIsAdminLevel_(actorName, actorEmail) {
  var name = String(actorName || "").trim().toLowerCase();
  var email = String(actorEmail || "").trim().toLowerCase();
  if (name === "admin" || name === "suraj" || name.indexOf("suraj ") === 0) return true;
  if (email === "admin@tarmal.com" || email === "admin@tarmalsteel.com" || email === "sap@tarmalsteel.com") return true;
  if (email.indexOf("suraj") === 0) return true;
  try {
    var users = readUsersCached_();
    for (var i = 0; i < users.length; i++) {
      var user = users[i] || {};
      var uname = String(user.name || "").trim().toLowerCase();
      var uuser = String(user.username || "").trim().toLowerCase();
      var uemail = String(user.email || "").trim().toLowerCase();
      var match = (email && uemail && email === uemail)
        || (name && (uname === name || uuser === name));
      if (match && user.rights && user.rights.manageUsers) return true;
    }
  } catch (error) {
    Logger.log(error);
  }
  return false;
}

function hierarchyEntryForActor_(actorName, actorEmail, maps) {
  maps = maps || readUserMasterMaps_();
  var email = String(actorEmail || "").trim().toLowerCase();
  if (email) {
    for (var i = 0; i < maps.entries.length; i++) {
      var entryEmail = String(maps.entries[i].email || "").trim().toLowerCase();
      if (entryEmail && entryEmail === email) return maps.entries[i];
    }
  }
  return findUserMasterEntry_(actorName, maps);
}

function isUserMasterAncestor_(seniorName, juniorName, maps) {
  maps = maps || readUserMasterMaps_();
  var senior = String(seniorName || "").trim();
  var junior = String(juniorName || "").trim();
  if (!senior || !junior) return false;
  if (namesMatchUserMaster_(senior, junior)) return false;
  var walker = findUserMasterEntry_(junior, maps);
  var guard = 0;
  while (walker && guard < 20) {
    guard += 1;
    var managerName = String(walker.manager || "").trim();
    if (!managerName) return false;
    if (namesMatchUserMaster_(managerName, senior)) return true;
    walker = findUserMasterEntry_(managerName, maps);
  }
  return false;
}

function actorIsJuniorOnTicket_(actorName, actorEmail, ticket, maps) {
  if (actorIsAdminLevel_(actorName, actorEmail)) return false;
  var assignees = ticketAssignees_(ticket);
  if (assignees.length < 2) return false;
  if (!String(actorName || "").trim() && !String(actorEmail || "").trim()) return false;
  maps = maps || readUserMasterMaps_();
  var actorEntry = hierarchyEntryForActor_(actorName, actorEmail, maps);
  var actorUser = actorEntry ? actorEntry.user : String(actorName || "").trim();
  if (!actorUser) return false;
  for (var i = 0; i < assignees.length; i++) {
    var other = assignees[i];
    if (namesMatchUserMaster_(other, actorUser)) continue;
    if (isUserMasterAncestor_(other, actorUser, maps)) return true;
  }
  return false;
}

function juniorCannotCompleteError_(data, oldTicket) {
  var status = data && (data.Status || data.status);
  if (!isCompletedStatus(status)) return "";
  var ticket = {
    Owner: (data && (data.Owner || data.owner)) || (oldTicket && oldTicket.Owner) || "",
    Assignees: (data && (data.Assignees || data.assignees))
      || (oldTicket && (oldTicket.Assignees || oldTicket.Owner))
      || ""
  };
  var actorName = resolveActorName_(data || {});
  var actorEmail = resolveActorEmail_(data || {});
  if (!actorIsJuniorOnTicket_(actorName, actorEmail, ticket, readUserMasterMaps_())) return "";
  return JUNIOR_COMPLETE_ERROR_;
}

function assertJuniorCannotComplete_(data, oldTicket) {
  var error = juniorCannotCompleteError_(data, oldTicket);
  if (error) throw new Error(error);
}

function readUserMasterMaps_() {
  const entries = readUserMaster_();
  const byUser = {};
  entries.forEach(function(entry) {
    const key = normalizeUserMasterKey_(entry.user);
    if (key && !byUser[key]) {
      byUser[key] = entry;
    }
  });
  return { entries: entries, byUser: byUser };
}

function findUserMasterEntry_(userName, maps) {
  if (!userName) return null;
  maps = maps || readUserMasterMaps_();
  const key = normalizeUserMasterKey_(userName);
  if (maps.byUser[key]) return maps.byUser[key];
  return maps.entries.find(function(entry) {
    return namesMatchUserMaster_(userName, entry.user);
  }) || null;
}

function getManagerEntryForUser_(ownerName, maps) {
  const ownerEntry = findUserMasterEntry_(ownerName, maps);
  if (!ownerEntry || !String(ownerEntry.manager || "").trim()) return null;
  const managerEntry = findUserMasterEntry_(ownerEntry.manager, maps);
  const managerName = managerEntry
    ? managerEntry.user
    : String(ownerEntry.manager || "").trim();
  const managerEmail = managerEntry
    ? String(managerEntry.email || "").trim()
    : lookupUserMasterEmail_(managerName, maps);
  return {
    user: managerName,
    manager: managerEntry ? managerEntry.manager : "",
    email: managerEmail
  };
}

function lookupUserMasterEmail_(userName, maps) {
  const entry = findUserMasterEntry_(userName, maps);
  return entry ? String(entry.email || "").trim() : "";
}

function resolveManagerEmailForOwner_(ownerName, maps) {
  maps = maps || readUserMasterMaps_();
  const owner = String(ownerName || "").trim();
  const ownerEntry = findUserMasterEntry_(owner, maps);
  if (!ownerEntry) {
    return {
      managerName: "",
      managerEmail: "",
      error: "Owner \"" + owner + "\" was not found in UserMaster."
    };
  }
  if (!String(ownerEntry.manager || "").trim()) {
    return {
      managerName: "",
      managerEmail: "",
      error: "Owner \"" + owner + "\" has no manager in UserMaster."
    };
  }

  const manager = getManagerEntryForUser_(owner, maps);
  const managerName = manager ? manager.user : ownerEntry.manager;
  const managerEmail = manager ? String(manager.email || "").trim() : lookupUserMasterEmail_(managerName, maps);
  if (!managerEmail) {
    return {
      managerName: managerName,
      managerEmail: "",
      error: "No email found for manager \"" + managerName + "\" in UserMaster."
    };
  }

  return {
    managerName: managerName,
    managerEmail: managerEmail,
    error: ""
  };
}

function ownerRequiresCompletionApproval_(ownerName, maps) {
  const ownerEntry = findUserMasterEntry_(ownerName, maps);
  return Boolean(ownerEntry && String(ownerEntry.manager || "").trim());
}

function canUserApproveCompletion_(actorName, actorEmail, ownerName, maps) {
  if (!ownerRequiresCompletionApproval_(ownerName, maps)) return false;
  const manager = getManagerEntryForUser_(ownerName, maps);
  if (!manager) return false;
  return actorMatchesUserMaster_(actorName, actorEmail, manager);
}

function isExactProjectType_(type) {
  // trim + case-insensitive EXACT match only — never includes("sap") / includes("infra").
  // "Daily - SAP" / "Daily - Infra" must NOT match.
  const value = String(type || "").trim().toLowerCase();
  return value === "sap" || value === "infra";
}

function typeEnteredProjectType_(nextType, previousType) {
  // Exact SAP / Infra only (not Daily - SAP / Daily - Infra).
  return isExactProjectType_(nextType) && !isExactProjectType_(previousType);
}

function resolveCompletionWorkflow_(oldStatus, requestedStatus, owner, actorName, actorEmail, ticketType) {
  // Manager completion approval removed for all types (including exact SAP / Infra).
  // Completed is written directly; legacy Pending Approval is never enforced.
  void oldStatus;
  void owner;
  void actorName;
  void actorEmail;
  void ticketType;
  if (isCompletedStatus(requestedStatus) || isPendingApprovalStatus_(requestedStatus)) {
    return { status: "Completed", approvalSent: false };
  }
  return { status: requestedStatus, approvalSent: false };
}

/**
 * Approval workflow removed:
 * - Completing any ticket (including SAP / Infra) → Completed directly
 * - Legacy Pending Approval may be left or completed by anyone
 */
function resolveTicketWorkflow_(oldTicket, requestedStatus, requestedType, owner, actorName, actorEmail) {
  const oldStatus = oldTicket ? String(oldTicket.Status || "") : "";
  const effectiveType = String(requestedType || (oldTicket && oldTicket.Type) || "").trim();
  return resolveCompletionWorkflow_(
    oldStatus,
    requestedStatus,
    owner,
    actorName,
    actorEmail,
    effectiveType
  );
}

function sendTaskCompletionApprovalEmail_(ticket, managerEntry, requesterName) {
  const managerEmail = String(managerEntry.email || "").trim();
  if (!managerEmail) return false;

  const taskName = String(ticket.Task || "").trim() || "Task";
  const owner = String(ticket.Owner || ticket.owner || "").trim();
  const requester = String(requesterName || owner).trim();
  const managerName = String(managerEntry.user || "").trim() || "Manager";
  const typeValue = String(ticket.Type || "").trim();
  const endDate = formatDateValue(ticket["End date"] || ticket.endDate);
  const notes = String(ticket.Notes || ticket.Remarks || "").trim();

  const subject = "Completion approval required | " + taskName;
  const plainBody =
    "Hi " + managerName + ",\n\n" +
    requester + " has requested completion approval for a task assigned to " + owner + ".\n\n" +
    "Task: " + taskName + "\n" +
    "Owner: " + owner + "\n" +
    "Type: " + typeValue + "\n" +
    "End Date: " + endDate + "\n" +
    "Notes: " + notes + "\n\n" +
    "Open the Tarmal IT Portal, find this ticket, and set the status to Completed to approve.\n\n" +
    "This is an automated notification from the Task Management System.";

  const htmlBody = `
    <div style="margin:0; padding:24px; background:#eef2f7; font-family:Arial, sans-serif;">
      <div style="max-width:580px; margin:0 auto; background:#ffffff; border:1px solid #d9e1e7; border-radius:14px; overflow:hidden; box-shadow:0 4px 14px rgba(0,0,0,0.10);">
        <div style="background:#9a3412; color:#ffffff; padding:20px 24px;">
          <div style="font-size:20px; font-weight:bold;">Completion Approval Required</div>
          <div style="font-size:12px; margin-top:5px; opacity:0.9;">Task Management System</div>
        </div>
        <div style="padding:24px; color:#333333; font-size:14px; line-height:1.6;">
          <p style="margin:0 0 12px 0;">Hi <strong>${escapeHtml(managerName)}</strong>,</p>
          <p style="margin:0 0 18px 0;">
            <strong>${escapeHtml(requester)}</strong> has requested completion approval for a task assigned to
            <strong>${escapeHtml(owner)}</strong>.
          </p>
          <table style="width:100%; border-collapse:collapse; font-size:14px;">
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc; width:35%;"><strong>Task</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(taskName)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Owner</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(owner)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Type</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(typeValue)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>End Date</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(endDate)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Notes</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(notes)}</td>
            </tr>
          </table>
          <p style="margin:18px 0 0 0;">
            Open the Tarmal IT Portal, find this ticket, and set the status to <strong>Completed</strong> to approve.
          </p>
        </div>
      </div>
    </div>
  `;

  MailApp.sendEmail({
    to: managerEmail,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody
  });
  return true;
}

function sendTaskProjectTypeApprovalEmail_(ticket, managerEntry, requesterName) {
  const managerEmail = String(managerEntry.email || "").trim();
  if (!managerEmail) return false;

  const taskName = String(ticket.Task || "").trim() || "Task";
  const owner = String(ticket.Owner || ticket.owner || "").trim();
  const requester = String(requesterName || owner).trim();
  const managerName = String(managerEntry.user || "").trim() || "Manager";
  const typeValue = String(ticket.Type || "").trim();
  const endDate = formatDateValue(ticket["End date"] || ticket.endDate);
  const notes = String(ticket.Notes || ticket.Remarks || "").trim();

  const subject = "Project type approval required | " + taskName;
  const plainBody =
    "Hi " + managerName + ",\n\n" +
    requester + " has set Type to " + typeValue + " for a task assigned to " + owner + ".\n\n" +
    "Task: " + taskName + "\n" +
    "Owner: " + owner + "\n" +
    "Type: " + typeValue + "\n" +
    "End Date: " + endDate + "\n" +
    "Notes: " + notes + "\n\n" +
    "Open the Tarmal IT Portal, find this ticket, and set status to Not started or In progress to approve the project type (or Completed to approve closure).\n\n" +
    "This is an automated notification from the Task Management System.";

  const htmlBody = `
    <div style="margin:0; padding:24px; background:#eef2f7; font-family:Arial, sans-serif;">
      <div style="max-width:580px; margin:0 auto; background:#ffffff; border:1px solid #d9e1e7; border-radius:14px; overflow:hidden; box-shadow:0 4px 14px rgba(0,0,0,0.10);">
        <div style="background:#1d4ed8; color:#ffffff; padding:20px 24px;">
          <div style="font-size:20px; font-weight:bold;">Project Type Approval Required</div>
          <div style="font-size:12px; margin-top:5px; opacity:0.9;">Task Management System</div>
        </div>
        <div style="padding:24px; color:#333333; font-size:14px; line-height:1.6;">
          <p style="margin:0 0 12px 0;">Hi <strong>${escapeHtml(managerName)}</strong>,</p>
          <p style="margin:0 0 18px 0;">
            <strong>${escapeHtml(requester)}</strong> has set Type to <strong>${escapeHtml(typeValue)}</strong>
            for a task assigned to <strong>${escapeHtml(owner)}</strong>.
          </p>
          <table style="width:100%; border-collapse:collapse; font-size:14px;">
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc; width:35%;"><strong>Task</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(taskName)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Owner</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(owner)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Type</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(typeValue)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>End Date</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(endDate)}</td>
            </tr>
            <tr>
              <td style="padding:11px; border:1px solid #e5e7eb; background:#f8fafc;"><strong>Notes</strong></td>
              <td style="padding:11px; border:1px solid #e5e7eb;">${escapeHtml(notes)}</td>
            </tr>
          </table>
          <p style="margin:18px 0 0 0;">
            Open the Tarmal IT Portal, find this ticket, and set status to
            <strong>Not started</strong> or <strong>In progress</strong> to approve the project type
            (or <strong>Completed</strong> to approve closure).
          </p>
        </div>
      </div>
    </div>
  `;

  MailApp.sendEmail({
    to: managerEmail,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody
  });
  return true;
}

function hasPendingApprovalEmailRows_(taskSheet) {
  const lastRow = taskSheet.getLastRow();
  const lastCol = taskSheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return false;

  const headers = taskSheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const normalized = headers.map(function(header) {
    return normalizeHeader_(header);
  });
  const statusCol = normalized.indexOf("status");
  if (statusCol === -1) return false;
  const approvalCol = normalized.indexOf("approval email sent");

  const statusValues = taskSheet.getRange(2, statusCol + 1, lastRow - 1, 1).getValues();
  const flagValues = approvalCol >= 0
    ? taskSheet.getRange(2, approvalCol + 1, lastRow - 1, 1).getValues()
    : null;

  for (var i = 0; i < statusValues.length; i++) {
    if (!isPendingApprovalStatus_(statusValues[i][0])) continue;
    // Only blank flags count as pending; rows already flagged (Yes or an
    // error message) must not trigger a full scan on every request.
    const flag = flagValues ? String(flagValues[i][0] || "").trim() : "";
    if (!flag) return true;
  }
  return false;
}

function sendPendingCompletionApprovalEmails(force) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const taskSheet = ss.getSheetByName(TASKS_SHEET);
  if (!taskSheet) return { sent: 0, lastSentTo: "", errors: [] };

  // Fast exit: skip the full-sheet scan when no row is awaiting an approval
  // email. Pass force=true (manual/menu runs) to always run the full scan,
  // which also retries rows whose previous send attempt failed.
  if (force !== true && !hasPendingApprovalEmailRows_(taskSheet)) {
    return { sent: 0, lastSentTo: "", errors: [] };
  }

  const approvalCol = ensureTasksApprovalEmailColumn_(taskSheet);
  const sheetInfo = getTasksSheetHeaders_(taskSheet);
  const columnMap = buildColumnMap_(sheetInfo.headers);
  const maps = readUserMasterMaps_();
  const values = taskSheet.getDataRange().getValues();
  const errors = [];
  var sent = 0;
  var lastSentTo = "";

  if (values.length <= 1) return { sent: 0, lastSentTo: "", errors: errors };

  for (var i = 1; i < values.length; i++) {
    const row = values[i];
    const ticket = rowToTicket_(row, columnMap, i + 1);
    if (!isPendingApprovalStatus_(ticket.Status)) continue;

    // Never email approvals for Daily-* / MOM / non-project — those must not use this flow.
    if (!isExactProjectType_(ticket.Type)) continue;

    const sentFlag = String(row[approvalCol] || "").trim();
    if (sentFlag === "Yes") continue;

    const resolved = resolveManagerEmailForOwner_(ticket.Owner, maps);
    if (!resolved.managerEmail) {
      const errorText = resolved.error || "No manager email found.";
      taskSheet.getRange(i + 1, approvalCol + 1).setValue(errorText);
      errors.push(errorText);
      continue;
    }

    try {
      const managerEntry = { user: resolved.managerName, email: resolved.managerEmail };
      // Pending Approval is completion-gated for exact SAP/Infra only.
      sendTaskCompletionApprovalEmail_(ticket, managerEntry, ticket.Owner);
      taskSheet.getRange(i + 1, approvalCol + 1).setValue("Yes");
      sent++;
      lastSentTo = resolved.managerEmail;
    } catch (emailError) {
      const errorText = String(emailError.message || emailError);
      taskSheet.getRange(i + 1, approvalCol + 1).setValue(errorText);
      errors.push(errorText);
      Logger.log(emailError);
    }
  }

  return { sent: sent, lastSentTo: lastSentTo, errors: errors };
}

function sendPendingCompletionApprovalEmailsManual() {
  const result = sendPendingCompletionApprovalEmails(true);
  SpreadsheetApp.getActiveSpreadsheet().toast(
    "Approval emails sent: " + result.sent +
      (result.errors.length ? " | Errors: " + result.errors.length : ""),
    "Tarmal IT",
    8
  );
}

function testCompletionApprovalEmail() {
  const maps = readUserMasterMaps_();
  const resolved = resolveManagerEmailForOwner_("Sushil", maps);
  if (!resolved.managerEmail) {
    throw new Error(resolved.error || "Could not resolve manager email for Sushil.");
  }

  sendTaskCompletionApprovalEmail_(
    {
      Task: "Approval email test",
      Owner: "Sushil",
      Type: "Daily - SAP",
      "End date": new Date(),
      Notes: "This is a test email from Tarmal IT Portal."
    },
    { user: resolved.managerName, email: resolved.managerEmail },
    "System Test"
  );

  SpreadsheetApp.getActiveSpreadsheet().toast(
    "Test approval email sent to " + resolved.managerEmail,
    "Tarmal IT",
    8
  );
}

function isCompletedStatus(status) {
  const value = String(status || "").trim().toLowerCase();

  return (
    value === "completed" ||
    value === "complete"
  );
}

function assertCompletedHasEndDate_(data) {
  if (!isCompletedStatus(data && data.Status)) {
    return;
  }

  const endDate = data["End date"] || data.endDate;
  if (!String(endDate || "").trim()) {
    throw new Error("End date is required before marking a ticket as Completed.");
  }
}


function isSameDate(value, dateToCompare) {
  if (!value) return false;

  const dateValue = new Date(value);

  if (isNaN(dateValue)) return false;

  return (
    dateValue.getFullYear() === dateToCompare.getFullYear() &&
    dateValue.getMonth() === dateToCompare.getMonth() &&
    dateValue.getDate() === dateToCompare.getDate()
  );
}


function getPriorityBadge(priority) {
  const value = String(priority || "").trim();

  let bg = "#e5e7eb";
  let color = "#374151";
  let label = value || "N/A";

  if (value === "20") {
    bg = "#fee2e2";
    color = "#991b1b";
    label = "High - 20";
  } else if (value === "50") {
    bg = "#fef3c7";
    color = "#92400e";
    label = "Medium - 50";
  } else if (value === "80") {
    bg = "#dcfce7";
    color = "#166534";
    label = "Low - 80";
  }

  return `
    <span style="display:inline-block; padding:5px 10px; border-radius:999px; background:${bg}; color:${color}; font-size:12px; font-weight:bold; white-space:nowrap;">
      ${escapeHtml(label)}
    </span>
  `;
}


function getStatusBadge(status) {
  const value = String(status || "").trim();

  let bg = "#e5e7eb";
  let color = "#374151";
  let label = value || "Blank";

  if (
    value === "Pending" ||
    value === "Not started" ||
    value === "Not Started"
  ) {
    bg = "#fee2e2";
    color = "#991b1b";
  } else if (
    value === "In Progress" ||
    value === "In progress"
  ) {
    bg = "#fef3c7";
    color = "#92400e";
  } else if (
    value === "Completed" ||
    value === "Complete"
  ) {
    bg = "#dcfce7";
    color = "#166534";
  } else if (value === PENDING_APPROVAL_STATUS) {
    bg = "#ffedd5";
    color = "#9a3412";
  }

  return `
    <span style="display:inline-block; padding:5px 10px; border-radius:999px; background:${bg}; color:${color}; font-size:12px; font-weight:bold; white-space:nowrap;">
      ${escapeHtml(label)}
    </span>
  `;
}


function formatDateValue(value) {
  if (!value) return "";

  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value)) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "dd-MMM-yyyy");
  }

  return String(value);
}


function escapeHtml(text) {
  if (text === null || text === undefined) return "";

  return String(text)
    .split("&").join("&amp;")
    .split("<").join("&lt;")
    .split(">").join("&gt;")
    .split('"').join("&quot;")
    .split("'").join("&#39;");
}

/**
 * Run this once from the Apps Script editor to grant Google Drive access.
 * Select setupDriveAccess in the Run menu, click Run, then Authorize.
 * Also ensures the recurring-tasks time-driven trigger exists.
 */
function setupDriveAccess() {
  const folder = getOrCreateAttachmentsFolder_();
  const info = getAttachmentsFolderInfo_();
  Logger.log("Drive folder ready: " + info.url);
  Logger.log("Parent folder: " + info.parentName);
  Logger.log("Files in folder: " + info.fileCount);
  const trigger = ensureRecurringTicketsTrigger_();
  Logger.log("Recurring tasks trigger: " + (trigger.created ? "created" : "already present"));
  const milestoneTrigger = ensureMilestoneRolloverTrigger_();
  Logger.log("Milestone rollover trigger: " + (milestoneTrigger.created ? "created" : "already present"));
  return info;
}

/* =====================================================
   RECURRING TASKS
   Tickets with Recurrence set are the active series head. A time-driven
   trigger creates the next Not-started ticket when Recurrence Next is due,
   copies Recurrence + RecurrenceNext onto that new ticket, and clears
   recurrence on the previous head (chain handoff). Type is independent of
   recurrence. Uncheck Recurring + save (or soft-delete) to stop the series.
===================================================== */

var RECURRENCE_WEEKDAY_ORDER_ = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
var RECURRENCE_JS_DAY_TO_ABBR_ = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function recurrenceWeekdayAlias_(token) {
  var key = String(token || "").trim().toLowerCase();
  if (key === "mon" || key === "monday" || key === "1") return "Mon";
  if (key === "tue" || key === "tues" || key === "tuesday" || key === "2") return "Tue";
  if (key === "wed" || key === "wednesday" || key === "3") return "Wed";
  if (key === "thu" || key === "thur" || key === "thurs" || key === "thursday" || key === "4") return "Thu";
  if (key === "fri" || key === "friday" || key === "5") return "Fri";
  if (key === "sat" || key === "saturday" || key === "6") return "Sat";
  if (key === "sun" || key === "sunday" || key === "0" || key === "7") return "Sun";
  return "";
}

function parseRecurrenceWeekdays_(raw) {
  var seen = {};
  var parts = String(raw || "").split(/[,|;/\s]+/);
  for (var i = 0; i < parts.length; i++) {
    var abbr = recurrenceWeekdayAlias_(parts[i]);
    if (abbr) seen[abbr] = true;
  }
  var ordered = [];
  for (var d = 0; d < RECURRENCE_WEEKDAY_ORDER_.length; d++) {
    if (seen[RECURRENCE_WEEKDAY_ORDER_[d]]) ordered.push(RECURRENCE_WEEKDAY_ORDER_[d]);
  }
  return ordered;
}

function parseRecurrenceWeekdaysFromValue_(value) {
  var text = String(value || "").trim();
  var match = text.match(/^(?:weekly|daily)\s*:\s*(.+)$/i);
  if (!match) return [];
  return parseRecurrenceWeekdays_(match[1]);
}

function isWeeklyRecurrence_(value) {
  var normalized = normalizeRecurrenceValue_(value);
  return normalized === "Weekly" || /^Weekly:/i.test(normalized);
}

function isDailyRecurrence_(value) {
  var normalized = normalizeRecurrenceValue_(value);
  return normalized === "Daily" || /^Daily:/i.test(normalized);
}

function buildWeeklyRecurrenceValue_(days) {
  var ordered = parseRecurrenceWeekdays_(
    Object.prototype.toString.call(days) === "[object Array]" ? days.join(",") : days
  );
  return ordered.length ? ("Weekly:" + ordered.join(",")) : "Weekly";
}

function buildDailyRecurrenceValue_(days) {
  var ordered = parseRecurrenceWeekdays_(
    Object.prototype.toString.call(days) === "[object Array]" ? days.join(",") : days
  );
  return ordered.length ? ("Daily:" + ordered.join(",")) : "Daily";
}

function normalizeRecurrenceValue_(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const lower = text.toLowerCase();
  if (lower === "daily" || lower === "day") return "Daily";
  if (lower === "weekly" || lower === "week") return "Weekly";
  if (lower === "monthly" || lower === "month") return "Monthly";
  var dailyDaysMatch = text.match(/^daily\s*:\s*(.+)$/i);
  if (dailyDaysMatch) {
    return buildDailyRecurrenceValue_(dailyDaysMatch[1]);
  }
  var weeklyDaysMatch = text.match(/^weekly\s*:\s*(.+)$/i);
  if (weeklyDaysMatch) {
    return buildWeeklyRecurrenceValue_(weeklyDaysMatch[1]);
  }
  const everyMatch = lower.match(/^every\s*:?\s*(\d+)\s*(d|day|days)?$/i)
    || lower.match(/^every:(\d+)$/i);
  if (everyMatch) {
    const days = Math.max(1, Math.min(365, Number(everyMatch[1]) || 0));
    return days ? ("Every:" + days) : "";
  }
  if (/^\d+$/.test(text)) {
    const days = Math.max(1, Math.min(365, Number(text)));
    return "Every:" + days;
  }
  return "";
}

function todaySheetDateKey_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function parseSheetDateKey_(value) {
  const key = sheetDateKey_(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const parts = key.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatDateKeyFromDate_(date) {
  if (!date || Object.prototype.toString.call(date) !== "[object Date]" || isNaN(date.getTime())) {
    return "";
  }
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function advanceRecurrenceDateKey_(dateKey, recurrence) {
  const normalized = normalizeRecurrenceValue_(recurrence);
  const base = parseSheetDateKey_(dateKey) || parseSheetDateKey_(todaySheetDateKey_());
  if (!base || !normalized) return todaySheetDateKey_();

  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  var weekdays = parseRecurrenceWeekdaysFromValue_(normalized);
  // Daily:Mon,Tue and Weekly:Mon,Tue both spawn on the next selected weekday.
  if (weekdays.length) {
    for (var offset = 1; offset <= 7; offset++) {
      var candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
      var abbr = RECURRENCE_JS_DAY_TO_ABBR_[candidate.getDay()];
      if (weekdays.indexOf(abbr) >= 0) {
        return formatDateKeyFromDate_(candidate);
      }
    }
  }
  if (normalized === "Daily") {
    next.setDate(next.getDate() + 1);
  } else if (isWeeklyRecurrence_(normalized)) {
    next.setDate(next.getDate() + 7);
  } else if (normalized === "Monthly") {
    next.setMonth(next.getMonth() + 1);
  } else if (/^Every:\d+$/i.test(normalized)) {
    const days = Math.max(1, Number(String(normalized).split(":")[1]) || 1);
    next.setDate(next.getDate() + days);
  } else {
    next.setDate(next.getDate() + 1);
  }
  return formatDateKeyFromDate_(next);
}

/**
 * If RecurrenceNext lands on a non-selected weekday (legacy / edited schedule),
 * snap forward to the next selected day so spawn does not create off-schedule rows.
 */
function snapRecurrenceNextToSchedule_(dateKey, recurrence) {
  var normalized = normalizeRecurrenceValue_(recurrence);
  var weekdays = parseRecurrenceWeekdaysFromValue_(normalized);
  if (!weekdays.length) return dateKey;
  var base = parseSheetDateKey_(dateKey);
  if (!base) return dateKey;
  var abbr = RECURRENCE_JS_DAY_TO_ABBR_[base.getDay()];
  if (weekdays.indexOf(abbr) >= 0) return dateKey;
  var prior = addDaysToDateKey_(dateKey, -1);
  return advanceRecurrenceDateKey_(prior || dateKey, normalized);
}

function addDaysToDateKey_(dateKey, days) {
  const base = parseSheetDateKey_(dateKey);
  if (!base) return "";
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  next.setDate(next.getDate() + Number(days || 0));
  return formatDateKeyFromDate_(next);
}

function daySpanBetweenKeys_(startKey, endKey) {
  const start = parseSheetDateKey_(startKey);
  const end = parseSheetDateKey_(endKey);
  if (!start || !end) return 0;
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000));
}

function isRecurringTemplateActive_(ticket) {
  if (!ticket) return false;
  if (!normalizeRecurrenceValue_(ticket.Recurrence || ticket.recurrence || "")) return false;
  if (isSoftDeletedStatus_(ticket.Status)) return false;
  // Completing a recurring ticket must not stop the series.
  return true;
}

function ensureRecurringTicketsTrigger_() {
  try {
    const existing = ScriptApp.getProjectTriggers().some(function(trigger) {
      return trigger.getHandlerFunction() === RECURRING_TICKETS_HANDLER_;
    });
    if (existing) {
      return { ok: true, created: false };
    }
    ScriptApp.newTrigger(RECURRING_TICKETS_HANDLER_)
      .timeBased()
      .everyHours(1)
      .create();
    return { ok: true, created: true };
  } catch (error) {
    Logger.log("ensureRecurringTicketsTrigger_ failed: " + error);
    return { ok: false, created: false, error: String(error && error.message || error) };
  }
}

/**
 * Call AFTER releasing the doPost write lock.
 * Installs the hourly trigger and creates any due recurring instances immediately.
 */
function kickRecurringTicketsAfterSave_() {
  const trigger = ensureRecurringTicketsTrigger_();
  const milestoneTrigger = ensureMilestoneRolloverTrigger_();
  var processed = null;
  var milestoneProcessed = null;
  try {
    processed = processRecurringTickets();
  } catch (error) {
    Logger.log("kickRecurringTicketsAfterSave_ process failed: " + error);
    processed = { ok: false, error: String(error && error.message || error) };
  }
  try {
    milestoneProcessed = processOpenMilestoneRollover();
  } catch (error) {
    Logger.log("kickRecurringTicketsAfterSave_ milestone rollover failed: " + error);
    milestoneProcessed = { ok: false, error: String(error && error.message || error) };
  }
  return {
    triggerOk: trigger.ok !== false,
    triggerCreated: trigger.created === true,
    triggerError: trigger.error || "",
    milestoneTriggerOk: milestoneTrigger.ok !== false,
    milestoneTriggerCreated: milestoneTrigger.created === true,
    processOk: processed && processed.ok !== false,
    created: processed && processed.created ? processed.created : 0,
    advanced: processed && processed.advanced ? processed.advanced : 0,
    processError: processed && processed.error ? processed.error : "",
    milestoneRolled: milestoneProcessed && milestoneProcessed.updated ? milestoneProcessed.updated : 0,
    milestoneProcessOk: milestoneProcessed && milestoneProcessed.ok !== false,
    milestoneProcessError: milestoneProcessed && milestoneProcessed.error ? milestoneProcessed.error : ""
  };
}

/**
 * Manual / menu entry: create the hourly recurring-tasks trigger if missing.
 */
function setupRecurringTicketsTrigger() {
  const result = ensureRecurringTicketsTrigger_();
  SpreadsheetApp.getActiveSpreadsheet().toast(
    result.created ? "Recurring tasks trigger created (hourly)." : "Recurring tasks trigger already exists.",
    "Tarmal IT",
    6
  );
  return result;
}

function buildTicketIdMap_(tickets) {
  const map = {};
  for (let i = 0; i < (tickets || []).length; i++) {
    const id = String(tickets[i] && tickets[i].ticketId || "").trim();
    if (id) map[id] = tickets[i];
  }
  return map;
}

/**
 * Walk RecurrenceParentId to the series root. Missing parents treat the
 * dangling parent id as the root so legacy children still group together.
 */
function resolveRecurringSeriesRootId_(ticket, byId) {
  if (!ticket) return "";
  const ids = byId || {};
  const seen = {};
  let cur = ticket;
  let guard = 0;
  while (cur && guard++ < 50) {
    const parentId = String(cur.RecurrenceParentId || "").trim();
    if (!parentId) {
      return String(cur.ticketId || "").trim();
    }
    if (seen[parentId]) return parentId;
    seen[parentId] = true;
    const parent = ids[parentId];
    if (!parent) return parentId;
    cur = parent;
  }
  return String(ticket.ticketId || "").trim();
}

function ticketInRecurringSeries_(ticket, seriesRootId, templateTicketId, byId) {
  if (!ticket) return false;
  const rootId = String(seriesRootId || "").trim();
  const templateId = String(templateTicketId || "").trim();
  const ticketId = String(ticket.ticketId || "").trim();
  const parentId = String(ticket.RecurrenceParentId || "").trim();
  if (templateId && ticketId === templateId) return true;
  if (rootId && ticketId === rootId) return true;
  if (parentId && (parentId === rootId || parentId === templateId)) return true;
  if (rootId) {
    const ticketRoot = resolveRecurringSeriesRootId_(ticket, byId);
    if (ticketRoot && ticketRoot === rootId) return true;
  }
  return false;
}

/**
 * Find any non-deleted series member whose Start date matches the period.
 * Matches by series root (not only direct ParentId === current head), so
 * legacy children that still point at the original root are found after handoff.
 */
function findRecurringChildForPeriod_(tickets, templateTicket, periodKey) {
  const period = calendarDayKey_(periodKey);
  if (!period) return null;

  // Back-compat: older callers passed a bare ticketId string.
  let template = templateTicket;
  let templateId = "";
  if (typeof templateTicket === "string" || typeof templateTicket === "number") {
    templateId = String(templateTicket || "").trim();
    template = null;
    for (let i = 0; i < (tickets || []).length; i++) {
      if (String(tickets[i].ticketId || "").trim() === templateId) {
        template = tickets[i];
        break;
      }
    }
  } else {
    templateId = String(template && template.ticketId || "").trim();
  }

  const byId = buildTicketIdMap_(tickets);
  const seriesRootId = (template
    ? resolveRecurringSeriesRootId_(template, byId)
    : "") || templateId;
  if (!seriesRootId && !templateId) return null;

  for (let i = 0; i < tickets.length; i++) {
    const ticket = tickets[i];
    if (isSoftDeletedStatus_(ticket.Status)) continue;
    if (!ticketMatchesOccurrenceDay_(ticket, periodKey)) continue;
    if (templateId && String(ticket.ticketId || "").trim() === templateId) continue;
    if (!ticketInRecurringSeries_(ticket, seriesRootId, templateId, byId)) continue;
    return ticket;
  }
  return null;
}

function hasRecurringChildForPeriod_(tickets, templateTicketId, periodKey) {
  return Boolean(findRecurringChildForPeriod_(tickets, templateTicketId, periodKey));
}

function isOpenOccurrenceCandidate_(ticket) {
  if (!ticket) return false;
  if (isSoftDeletedStatus_(ticket.Status)) return false;
  if (isCompletedStatus(ticket.Status)) return false;
  if (Number(ticket.parentSheetRow || 0) > 0) return false;
  return true;
}

function ticketHasRecurrenceValue_(ticket) {
  return Boolean(normalizeRecurrenceValue_(ticket && (ticket.Recurrence || ticket.recurrence) || ""));
}

function sameTicketIdentity_(left, right) {
  if (!left || !right) return false;
  const leftId = String(left.ticketId || "").trim();
  const rightId = String(right.ticketId || "").trim();
  if (leftId && rightId) return leftId === rightId;
  const leftRow = Number(left.sheetRow) || 0;
  const rightRow = Number(right.sheetRow) || 0;
  return Boolean(leftRow && rightRow && leftRow === rightRow);
}

function pad2_(value) {
  const text = String(value);
  return text.length >= 2 ? text : ("0" + text);
}

/**
 * Calendar-day keys for one cell. ISO and Date values contribute one key.
 * Ambiguous slash dates contribute both day/month and month/day readings so
 * "9/10/2026" and "2026-10-09" can still be the same occurrence.
 */
function occurrenceDayKeys_(value) {
  const keys = [];
  const seen = {};
  function add(key) {
    if (!key || seen[key]) return;
    seen[key] = true;
    keys.push(key);
  }
  add(calendarDayKey_(value));
  if (value === null || value === undefined || value === "") return keys;
  if (Object.prototype.toString.call(value) === "[object Date]") return keys;
  const slash = String(value).trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  if (!slash) return keys;
  const a = Number(slash[1]);
  const b = Number(slash[2]);
  const year = Number(slash[3]);
  if (a >= 1 && a <= 12 && b >= 1 && b <= 31) {
    add(year + "-" + pad2_(a) + "-" + pad2_(b));
  }
  if (b >= 1 && b <= 12 && a >= 1 && a <= 31) {
    add(year + "-" + pad2_(b) + "-" + pad2_(a));
  }
  return keys;
}

function ticketOccurrenceDayKeys_(ticket) {
  const startKeys = occurrenceDayKeys_(ticket && ticket["Start date"]);
  if (startKeys.length) return startKeys;
  return occurrenceDayKeys_(ticket && ticket.Milestone);
}

function ticketMatchesOccurrenceDay_(ticket, periodKey) {
  const periodKeys = occurrenceDayKeys_(periodKey);
  if (!periodKeys.length || !ticket) return false;
  const ticketKeys = ticketOccurrenceDayKeys_(ticket);
  for (let i = 0; i < ticketKeys.length; i++) {
    if (periodKeys.indexOf(ticketKeys[i]) >= 0) return true;
  }
  return false;
}

/** Collapse whitespace and punctuation so "Daily backup." and "daily  backup" match. */
function normalizeLooseIdentity_(value) {
  return String(value || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\u00a0/g, " ")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Same occurrence for open-twin cleanup: loose Task + calendar day + loose Owner.
 * Type is ignored (Daily - Infra vs Daily Infra). Owner stays in the key so two
 * people with the same daily task are not merged. Series-root grouping catches
 * twins whose owner text changed.
 */
function occurrenceGroupKey_(ticket) {
  const task = normalizeLooseIdentity_(ticket && ticket.Task);
  const day = calendarDayKey_(ticket && ticket["Start date"]);
  const owner = normalizeLooseIdentity_(ticket && ticket.Owner);
  if (!task || !day) return "";
  return task + "\n" + day + "\n" + owner;
}

/**
 * Open ticket with the same loose Task + start day + loose Owner.
 * Type is not required. Used so processRecurringTickets does not append a twin.
 */
function findOpenOccurrenceByTaskAndStart_(tickets, template, periodKey) {
  const taskKey = normalizeLooseIdentity_(template && template.Task);
  const ownerKey = normalizeLooseIdentity_(template && template.Owner);
  const templateId = String(template && template.ticketId || "").trim();
  const templateRow = Number(template && template.sheetRow) || 0;
  if (!taskKey || !occurrenceDayKeys_(periodKey).length) return null;

  let match = null;
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!isOpenOccurrenceCandidate_(ticket)) continue;
    if (templateId && String(ticket.ticketId || "").trim() === templateId) continue;
    if (templateRow && Number(ticket.sheetRow) === templateRow) continue;
    if (normalizeLooseIdentity_(ticket.Task) !== taskKey) continue;
    if (normalizeLooseIdentity_(ticket.Owner) !== ownerKey) continue;
    if (!ticketMatchesOccurrenceDay_(ticket, periodKey)) continue;
    if (!match) {
      match = ticket;
      continue;
    }
    if (ticketHasRecurrenceValue_(ticket) && !ticketHasRecurrenceValue_(match)) {
      match = ticket;
    }
  }
  return match;
}

function lookupSeriesRecurrence_(tickets, taskKey, ownerKey) {
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!ticket || isSoftDeletedStatus_(ticket.Status)) continue;
    if (normalizeLooseIdentity_(ticket.Task) !== taskKey) continue;
    if (normalizeLooseIdentity_(ticket.Owner) !== ownerKey) continue;
    if (!ticketHasRecurrenceValue_(ticket)) continue;
    return {
      value: normalizeRecurrenceValue_(ticket.Recurrence || ticket.recurrence || ""),
      next: calendarDayKey_(ticket.RecurrenceNext)
    };
  }
  return null;
}

function periodReserveKeys_(template, periodKey, seriesRootId) {
  const day = calendarDayKey_(periodKey) || "";
  const keys = [];
  const task = normalizeLooseIdentity_(template && template.Task);
  const owner = normalizeLooseIdentity_(template && template.Owner);
  if (task && day) keys.push("task\n" + task + "\n" + owner + "\n" + day);
  const root = String(seriesRootId || "").trim();
  if (root && day) keys.push("series\n" + root + "\n" + day);
  return keys;
}

function rememberReservedPeriod_(reserved, template, periodKey, seriesRootId) {
  const keys = periodReserveKeys_(template, periodKey, seriesRootId);
  for (let i = 0; i < keys.length; i++) reserved[keys[i]] = true;
}

function periodAlreadyReserved_(reserved, template, periodKey, seriesRootId) {
  const keys = periodReserveKeys_(template, periodKey, seriesRootId);
  for (let i = 0; i < keys.length; i++) {
    if (reserved[keys[i]]) return true;
  }
  return false;
}

function softDeleteDuplicateOccurrence_(sheet, columnMap, ticket) {
  if (!ticket || !ticket.sheetRow) return false;
  if (isSoftDeletedStatus_(ticket.Status)) return false;
  const statusIndex = resolveColumnIndex_(columnMap, "status");
  if (statusIndex < 0) return false;
  sheet.getRange(ticket.sheetRow, statusIndex + 1).setValue(SOFT_DELETED_STATUS_);
  ticket.Status = SOFT_DELETED_STATUS_;
  clearTicketRecurrenceFields_(sheet, columnMap, ticket);
  try {
    sheet.hideRows(ticket.sheetRow);
  } catch (hideError) {
    Logger.log(hideError);
  }
  return true;
}

/**
 * Soft-delete extra open rows that are the same recurring occurrence.
 * Keeps the row that has Recurrence. If none do, keeps the newest sheet row
 * and copies Recurrence from the series when a sibling still has it.
 * Skips groups that are not part of a recurring series.
 */
function dedupeDuplicateOpenOccurrences_(sheet, columnMap, tickets) {
  const groups = {};
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!isOpenOccurrenceCandidate_(ticket)) continue;
    const key = occurrenceGroupKey_(ticket);
    if (!key) continue;
    if (!groups[key]) groups[key] = [];
    groups[key].push(ticket);
  }

  let removed = 0;
  const keys = Object.keys(groups);
  for (let g = 0; g < keys.length; g++) {
    const members = groups[keys[g]];
    if (!members || members.length < 2) continue;

    const sample = members[0];
    const taskKey = normalizeLooseIdentity_(sample.Task);
    const ownerKey = normalizeLooseIdentity_(sample.Owner);
    let seriesLinked = false;
    for (let m = 0; m < members.length; m++) {
      if (ticketHasRecurrenceValue_(members[m]) || String(members[m].RecurrenceParentId || "").trim()) {
        seriesLinked = true;
        break;
      }
    }
    const seriesRecurrence = lookupSeriesRecurrence_(tickets, taskKey, ownerKey);
    if (!seriesLinked && !seriesRecurrence) continue;

    const withRecurrence = [];
    for (let m = 0; m < members.length; m++) {
      if (ticketHasRecurrenceValue_(members[m])) withRecurrence.push(members[m]);
    }
    const pool = (withRecurrence.length ? withRecurrence : members).slice();
    pool.sort(compareRecurringOccurrenceNewestFirst_);
    const keeper = pool[0];
    if (!keeper) continue;

    if (!ticketHasRecurrenceValue_(keeper) && seriesRecurrence && seriesRecurrence.value) {
      let nextKey = seriesRecurrence.next;
      if (!nextKey) {
        nextKey = advanceRecurrenceDateKey_(
          calendarDayKey_(keeper["Start date"]) || todaySheetDateKey_(),
          seriesRecurrence.value
        );
      }
      writeTicketRecurrenceFields_(sheet, columnMap, keeper, seriesRecurrence.value, nextKey);
    }

    if (!String(keeper.RecurrenceParentId || "").trim()) {
      let parentId = "";
      for (let m = 0; m < members.length; m++) {
        const pid = String(members[m].RecurrenceParentId || "").trim();
        if (pid && pid !== String(keeper.ticketId || "").trim()) {
          parentId = pid;
          break;
        }
      }
      if (parentId) {
        const parentIdIndex = resolveColumnIndex_(columnMap, "recurrenceParentId");
        if (parentIdIndex >= 0 && keeper.sheetRow) {
          sheet.getRange(keeper.sheetRow, parentIdIndex + 1).setValue(parentId);
          keeper.RecurrenceParentId = parentId;
        }
      }
    }

    for (let m = 0; m < members.length; m++) {
      const member = members[m];
      if (sameTicketIdentity_(member, keeper)) continue;
      if (softDeleteDuplicateOccurrence_(sheet, columnMap, member)) removed += 1;
    }
  }
  removed += dedupeSeriesSameDayOpenTwins_(sheet, columnMap, tickets);
  removed += dedupeBlankRecurrenceOpenTwins_(sheet, columnMap, tickets);
  removed += dedupeSameTicketIdOpenRows_(sheet, columnMap, tickets);
  removed += dedupeOlderOpenSeriesCopies_(sheet, columnMap, tickets);
  return removed;
}

function isOpenSeriesTwinCandidate_(ticket) {
  if (!ticket) return false;
  if (isSoftDeletedStatus_(ticket.Status)) return false;
  if (isCompletedStatus(ticket.Status)) return false;
  return true;
}

function pickOpenTwinKeeper_(members) {
  const withRecurrence = [];
  for (let m = 0; m < members.length; m++) {
    if (ticketHasRecurrenceValue_(members[m])) withRecurrence.push(members[m]);
  }
  const pool = (withRecurrence.length ? withRecurrence : members).slice();
  pool.sort(compareRecurringOccurrenceNewestFirst_);
  return pool[0] || null;
}

function softDeleteOpenTwinMembers_(sheet, columnMap, members, keeper) {
  let removed = 0;
  for (let m = 0; m < members.length; m++) {
    if (sameTicketIdentity_(members[m], keeper)) continue;
    if (softDeleteDuplicateOccurrence_(sheet, columnMap, members[m])) removed += 1;
  }
  return removed;
}

/**
 * Same series + same start day, even when Task / Type / Owner text differs.
 * Keeps the Recurrence row and soft-deletes the blank-Recurrence twin.
 * Sub-tasks are included so a spawned copy is not left beside its parent row.
 */
function dedupeSeriesSameDayOpenTwins_(sheet, columnMap, tickets) {
  const byId = buildTicketIdMap_(tickets);
  const groups = {};
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!isOpenSeriesTwinCandidate_(ticket)) continue;
    const hasRecurrence = ticketHasRecurrenceValue_(ticket);
    const parentId = String(ticket.RecurrenceParentId || "").trim();
    if (!hasRecurrence && !parentId) continue;
    const rootId = resolveRecurringSeriesRootId_(ticket, byId)
      || String(ticket.ticketId || "").trim();
    const day = calendarDayKey_(ticket["Start date"]);
    if (!rootId || !day) continue;
    const key = rootId + "\n" + day;
    if (!groups[key]) groups[key] = [];
    groups[key].push(ticket);
  }

  let removed = 0;
  const keys = Object.keys(groups);
  for (let g = 0; g < keys.length; g++) {
    const members = groups[keys[g]];
    if (!members || members.length < 2) continue;
    const keeper = pickOpenTwinKeeper_(members);
    if (!keeper) continue;
    removed += softDeleteOpenTwinMembers_(sheet, columnMap, members, keeper);
  }
  return removed;
}

/**
 * Blank-Recurrence row whose start day is the same occurrence as the series
 * head, including slash-date readings that do not share a primary day key.
 */
function dedupeBlankRecurrenceOpenTwins_(sheet, columnMap, tickets) {
  const byId = buildTicketIdMap_(tickets);
  let removed = 0;
  for (let h = 0; h < (tickets || []).length; h++) {
    const head = tickets[h];
    if (!isOpenSeriesTwinCandidate_(head) || !ticketHasRecurrenceValue_(head)) continue;
    const headRoot = resolveRecurringSeriesRootId_(head, byId)
      || String(head.ticketId || "").trim();
    const headTask = normalizeLooseIdentity_(head.Task);
    const headOwner = normalizeLooseIdentity_(head.Owner);
    for (let i = 0; i < tickets.length; i++) {
      const twin = tickets[i];
      if (!isOpenSeriesTwinCandidate_(twin) || sameTicketIdentity_(twin, head)) continue;
      if (ticketHasRecurrenceValue_(twin)) continue;
      const parentId = String(twin.RecurrenceParentId || "").trim();
      const sameSeries = Boolean(headRoot) && ticketInRecurringSeries_(twin, headRoot, head.ticketId, byId);
      const sameTaskOwner = normalizeLooseIdentity_(twin.Task) === headTask
        && normalizeLooseIdentity_(twin.Owner) === headOwner;
      if (!sameSeries && !(parentId && sameTaskOwner)) continue;
      if (!ticketMatchesOccurrenceDay_(twin, head["Start date"])) continue;
      if (softDeleteDuplicateOccurrence_(sheet, columnMap, twin)) removed += 1;
    }
  }
  return removed;
}

/**
 * Create retries that already inserted a second row with the same Ticket ID.
 * Keeps the earliest open row (the one the client stored) and soft-deletes the rest.
 */
function dedupeSameTicketIdOpenRows_(sheet, columnMap, tickets) {
  const groups = {};
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!isOpenSeriesTwinCandidate_(ticket)) continue;
    const id = String(ticket.ticketId || "").trim();
    if (!id) continue;
    if (!groups[id]) groups[id] = [];
    groups[id].push(ticket);
  }

  let removed = 0;
  const ids = Object.keys(groups);
  for (let g = 0; g < ids.length; g++) {
    const members = groups[ids[g]];
    if (!members || members.length < 2) continue;
    let keeper = members[0];
    for (let m = 1; m < members.length; m++) {
      if ((Number(members[m].sheetRow) || 0) < (Number(keeper.sheetRow) || 0)) keeper = members[m];
    }
    if (!ticketHasRecurrenceValue_(keeper)) {
      for (let m = 0; m < members.length; m++) {
        if (!ticketHasRecurrenceValue_(members[m])) continue;
        const recurrenceValue = normalizeRecurrenceValue_(members[m].Recurrence || members[m].recurrence || "");
        if (!recurrenceValue) continue;
        writeTicketRecurrenceFields_(
          sheet,
          columnMap,
          keeper,
          recurrenceValue,
          calendarDayKey_(members[m].RecurrenceNext)
            || advanceRecurrenceDateKey_(
              calendarDayKey_(keeper["Start date"]) || todaySheetDateKey_(),
              recurrenceValue
            )
        );
        break;
      }
    }
    removed += softDeleteOpenTwinMembers_(sheet, columnMap, members, keeper);
  }
  return removed;
}

function lookupSeriesPriority_(tickets, template) {
  const existing = String(template && template.Priority || "").trim();
  if (existing) return existing;
  const byId = buildTicketIdMap_(tickets);
  const templateId = String(template && template.ticketId || "").trim();
  const rootId = resolveRecurringSeriesRootId_(template, byId) || templateId;
  const taskKey = normalizeLooseIdentity_(template && template.Task);
  const ownerKey = normalizeLooseIdentity_(template && template.Owner);
  let found = "";
  let foundRow = 0;
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!ticket || isSoftDeletedStatus_(ticket.Status)) continue;
    const priority = String(ticket.Priority || "").trim();
    if (!priority) continue;
    const sameSeries = ticketInRecurringSeries_(ticket, rootId, templateId, byId);
    const sameLoose = normalizeLooseIdentity_(ticket.Task) === taskKey
      && normalizeLooseIdentity_(ticket.Owner) === ownerKey;
    if (!sameSeries && !sameLoose) continue;
    const row = Number(ticket.sheetRow) || 0;
    if (!found || row >= foundRow) {
      found = priority;
      foundRow = row;
    }
  }
  return found;
}

function writeTicketPriorityIfEmpty_(sheet, columnMap, ticket, priority) {
  const value = String(priority || "").trim();
  if (!ticket || !ticket.sheetRow || !value) return;
  if (String(ticket.Priority || "").trim()) return;
  const priorityIndex = resolveColumnIndex_(columnMap, "priority");
  if (priorityIndex < 0) return;
  sheet.getRange(ticket.sheetRow, priorityIndex + 1).setValue(value);
  ticket.Priority = value;
}

/**
 * Any still-open member of this recurring series, including leftovers whose
 * Start date rolled off while Milestone stayed current.
 */
function findOpenSeriesOccurrence_(tickets, template) {
  if (!template) return null;
  const byId = buildTicketIdMap_(tickets);
  const templateId = String(template.ticketId || "").trim();
  const seriesRootId = resolveRecurringSeriesRootId_(template, byId) || templateId;
  const taskKey = normalizeLooseIdentity_(template.Task);
  const ownerKey = normalizeLooseIdentity_(template.Owner);
  let match = null;
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!isOpenOccurrenceCandidate_(ticket)) continue;
    const sameSeries = ticketInRecurringSeries_(ticket, seriesRootId, templateId, byId);
    const parentId = String(ticket.RecurrenceParentId || "").trim();
    const sameLoose = taskKey
      && normalizeLooseIdentity_(ticket.Task) === taskKey
      && normalizeLooseIdentity_(ticket.Owner) === ownerKey
      && (ticketHasRecurrenceValue_(ticket) || parentId);
    if (!sameSeries && !sameLoose) continue;
    if (!match || compareRecurringOccurrenceNewestFirst_(ticket, match) < 0) {
      match = ticket;
    }
  }
  return match;
}

function carryForwardOpenSeriesOccurrence_(sheet, columnMap, ticket, periodKey, tickets) {
  if (!ticket || !ticket.sheetRow) return ticket;
  const day = calendarDayKey_(periodKey) || todaySheetDateKey_();
  const currentStart = calendarDayKey_(ticket["Start date"]);
  const currentMilestone = calendarDayKey_(ticket.Milestone);
  if (currentStart !== day) {
    const startIndex = resolveColumnIndex_(columnMap, "startDate");
    if (startIndex >= 0) {
      sheet.getRange(ticket.sheetRow, startIndex + 1).setValue(toSheetDate_(day));
    }
    ticket["Start date"] = day;
  }
  if (currentMilestone !== day) {
    const milestoneIndex = resolveColumnIndex_(columnMap, "milestone");
    if (milestoneIndex >= 0) {
      sheet.getRange(ticket.sheetRow, milestoneIndex + 1).setValue(toSheetDate_(day));
    }
    ticket.Milestone = day;
  }
  writeTicketPriorityIfEmpty_(sheet, columnMap, ticket, lookupSeriesPriority_(tickets, ticket));
  return ticket;
}

/**
 * One open occurrence per recurring series. Older leftovers are soft-deleted
 * so Tickets cannot show High/Low twins with the same Milestone.
 */
function dedupeOlderOpenSeriesCopies_(sheet, columnMap, tickets) {
  const byId = buildTicketIdMap_(tickets);
  const groups = {};
  for (let i = 0; i < (tickets || []).length; i++) {
    const ticket = tickets[i];
    if (!isOpenOccurrenceCandidate_(ticket)) continue;
    const hasRecurrence = ticketHasRecurrenceValue_(ticket);
    const parentId = String(ticket.RecurrenceParentId || "").trim();
    const taskKey = normalizeLooseIdentity_(ticket.Task);
    const ownerKey = normalizeLooseIdentity_(ticket.Owner);
    const seriesRecurrence = lookupSeriesRecurrence_(tickets, taskKey, ownerKey);
    if (!hasRecurrence && !parentId && !seriesRecurrence) continue;
    const rootId = resolveRecurringSeriesRootId_(ticket, byId)
      || String(ticket.ticketId || "").trim();
    const key = (rootId && (hasRecurrence || parentId))
      ? ("id:" + rootId)
      : ("loose:" + taskKey + "\n" + ownerKey);
    if (!taskKey || !key || key === "id:" || key === "loose:\n") continue;
    if (!groups[key]) groups[key] = [];
    groups[key].push(ticket);
  }

  let removed = 0;
  const keys = Object.keys(groups);
  for (let g = 0; g < keys.length; g++) {
    const members = groups[keys[g]];
    if (!members || members.length < 2) continue;
    const keeper = pickOpenTwinKeeper_(members);
    if (!keeper) continue;
    writeTicketPriorityIfEmpty_(sheet, columnMap, keeper, lookupSeriesPriority_(tickets, keeper));
    removed += softDeleteOpenTwinMembers_(sheet, columnMap, members, keeper);
  }
  return removed;
}

/**
 * Completing one series copy soft-deletes other open copies. Recurrence is
 * copied onto the completed head so the next scheduled occurrence still spawns.
 */
function collapseOpenSeriesTwinsAfterComplete_(sheet, columnMap, completedTicket) {
  if (!sheet || !completedTicket) return 0;
  const sheetInfo = getTasksSheetHeaders_(sheet);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const values = sheet.getRange(2, 1, lastRow, sheetInfo.lastColumn).getValues();
  const tickets = [];
  for (let i = 0; i < values.length; i++) {
    tickets.push(rowToTicket_(values[i], columnMap, i + 2));
  }

  const byId = buildTicketIdMap_(tickets);
  const completedId = String(completedTicket.ticketId || "").trim();
  const seriesRootId = resolveRecurringSeriesRootId_(completedTicket, byId) || completedId;
  const taskKey = normalizeLooseIdentity_(completedTicket.Task);
  const ownerKey = normalizeLooseIdentity_(completedTicket.Owner);
  const seriesLinked = ticketHasRecurrenceValue_(completedTicket)
    || String(completedTicket.RecurrenceParentId || "").trim()
    || lookupSeriesRecurrence_(tickets, taskKey, ownerKey);
  if (!seriesLinked) return 0;

  let recurrenceValue = normalizeRecurrenceValue_(completedTicket.Recurrence || completedTicket.recurrence || "");
  let recurrenceNext = sheetDateKey_(completedTicket.RecurrenceNext);
  let removed = 0;
  for (let i = 0; i < tickets.length; i++) {
    const ticket = tickets[i];
    if (!isOpenOccurrenceCandidate_(ticket)) continue;
    if (completedId && String(ticket.ticketId || "").trim() === completedId) continue;
    if (Number(ticket.sheetRow) && Number(ticket.sheetRow) === Number(completedTicket.sheetRow)) continue;
    const sameSeries = ticketInRecurringSeries_(ticket, seriesRootId, completedId, byId);
    const sameLoose = normalizeLooseIdentity_(ticket.Task) === taskKey
      && normalizeLooseIdentity_(ticket.Owner) === ownerKey
      && (ticketHasRecurrenceValue_(ticket) || String(ticket.RecurrenceParentId || "").trim());
    if (!sameSeries && !sameLoose) continue;
    if (!recurrenceValue && ticketHasRecurrenceValue_(ticket)) {
      recurrenceValue = normalizeRecurrenceValue_(ticket.Recurrence || ticket.recurrence || "");
      recurrenceNext = sheetDateKey_(ticket.RecurrenceNext);
    }
    writeTicketPriorityIfEmpty_(sheet, columnMap, completedTicket, ticket.Priority);
    if (softDeleteDuplicateOccurrence_(sheet, columnMap, ticket)) removed += 1;
  }

  if (recurrenceValue && !ticketHasRecurrenceValue_(completedTicket)) {
    if (!recurrenceNext) {
      recurrenceNext = advanceRecurrenceDateKey_(
        calendarDayKey_(completedTicket["Start date"]) || todaySheetDateKey_(),
        recurrenceValue
      );
    }
    writeTicketRecurrenceFields_(sheet, columnMap, completedTicket, recurrenceValue, recurrenceNext);
  }
  return removed;
}

function compareRecurringOccurrenceNewestFirst_(left, right) {
  const leftStart = calendarDayKey_(left && left["Start date"]) || "";
  const rightStart = calendarDayKey_(right && right["Start date"]) || "";
  if (leftStart !== rightStart) {
    return leftStart < rightStart ? 1 : -1;
  }
  return (Number(right && right.sheetRow) || 0) - (Number(left && left.sheetRow) || 0);
}

/**
 * One active Recurrence head per series: the newest open occurrence.
 * Upgrades legacy children with blank Recurrence; clears older heads.
 */
function repairRecurringSeriesHeads_(sheet, columnMap, tickets) {
  const byId = buildTicketIdMap_(tickets);
  const groups = {};
  let repaired = 0;

  for (let i = 0; i < tickets.length; i++) {
    const ticket = tickets[i];
    if (isSoftDeletedStatus_(ticket.Status)) continue;
    const hasRecurrence = Boolean(normalizeRecurrenceValue_(ticket.Recurrence || ticket.recurrence || ""));
    const parentId = String(ticket.RecurrenceParentId || "").trim();
    if (!hasRecurrence && !parentId) continue;
    const rootId = resolveRecurringSeriesRootId_(ticket, byId)
      || String(ticket.ticketId || "").trim();
    if (!rootId) continue;
    if (!groups[rootId]) groups[rootId] = [];
    groups[rootId].push(ticket);
  }

  const rootIds = Object.keys(groups);
  for (let g = 0; g < rootIds.length; g++) {
    const rootId = rootIds[g];
    const members = groups[rootId];
    const withRecurrence = [];
    const openMembers = [];
    for (let m = 0; m < members.length; m++) {
      const member = members[m];
      if (normalizeRecurrenceValue_(member.Recurrence || member.recurrence || "")) {
        withRecurrence.push(member);
      }
      if (!isCompletedStatus(member.Status)) {
        openMembers.push(member);
      }
    }
    if (!withRecurrence.length) continue;

    const headPool = openMembers.length ? openMembers : withRecurrence;
    headPool.sort(compareRecurringOccurrenceNewestFirst_);
    const head = headPool[0];
    if (!head) continue;

    let recurrenceValue = normalizeRecurrenceValue_(head.Recurrence || head.recurrence || "");
    if (!recurrenceValue) {
      recurrenceValue = normalizeRecurrenceValue_(
        withRecurrence[0].Recurrence || withRecurrence[0].recurrence || ""
      );
    }
    if (!recurrenceValue) continue;

    let recurrenceNext = sheetDateKey_(head.RecurrenceNext);
    if (!recurrenceNext) {
      for (let w = 0; w < withRecurrence.length; w++) {
        recurrenceNext = sheetDateKey_(withRecurrence[w].RecurrenceNext);
        if (recurrenceNext) break;
      }
    }
    if (!recurrenceNext) {
      recurrenceNext = advanceRecurrenceDateKey_(
        sheetDateKey_(head["Start date"]) || todaySheetDateKey_(),
        recurrenceValue
      );
    }

    if (!normalizeRecurrenceValue_(head.Recurrence || head.recurrence || "")
      || sheetDateKey_(head.RecurrenceNext) !== recurrenceNext) {
      writeTicketRecurrenceFields_(sheet, columnMap, head, recurrenceValue, recurrenceNext);
      repaired += 1;
    }

    if (String(head.ticketId || "").trim() !== rootId
      && !String(head.RecurrenceParentId || "").trim()) {
      const parentIdIndex = resolveColumnIndex_(columnMap, "recurrenceParentId");
      if (parentIdIndex >= 0 && head.sheetRow) {
        sheet.getRange(head.sheetRow, parentIdIndex + 1).setValue(rootId);
        head.RecurrenceParentId = rootId;
        repaired += 1;
      }
    }

    for (let m = 0; m < members.length; m++) {
      const member = members[m];
      if (String(member.ticketId || "").trim() === String(head.ticketId || "").trim()) continue;
      if (!normalizeRecurrenceValue_(member.Recurrence || member.recurrence || "")) continue;
      clearTicketRecurrenceFields_(sheet, columnMap, member);
      repaired += 1;
    }
  }

  return repaired;
}

/**
 * After saving a ticket as the series head, clear Recurrence on every other
 * member so only one checkbox stays checked.
 */
function clearOtherSeriesRecurrenceHeads_(sheet, columnMap, headTicket, allTickets) {
  if (!sheet || !headTicket) return 0;
  const tickets = allTickets || [];
  if (!tickets.length) {
    const sheetInfo = getTasksSheetHeaders_(sheet);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return 0;
    const values = sheet.getRange(2, 1, lastRow, sheetInfo.lastColumn).getValues();
    for (let i = 0; i < values.length; i++) {
      tickets.push(rowToTicket_(values[i], columnMap, i + 2));
    }
  }
  const byId = buildTicketIdMap_(tickets);
  const headId = String(headTicket.ticketId || "").trim();
  const seriesRootId = resolveRecurringSeriesRootId_(headTicket, byId) || headId;
  if (!seriesRootId && !headId) return 0;

  let cleared = 0;
  for (let i = 0; i < tickets.length; i++) {
    const ticket = tickets[i];
    if (isSoftDeletedStatus_(ticket.Status)) continue;
    if (headId && String(ticket.ticketId || "").trim() === headId) continue;
    if (Number(ticket.sheetRow) && Number(headTicket.sheetRow)
      && Number(ticket.sheetRow) === Number(headTicket.sheetRow)) continue;
    if (!normalizeRecurrenceValue_(ticket.Recurrence || ticket.recurrence || "")) continue;
    if (!ticketInRecurringSeries_(ticket, seriesRootId, headId, byId)) continue;
    clearTicketRecurrenceFields_(sheet, columnMap, ticket);
    cleared += 1;
  }
  return cleared;
}

function clearTicketRecurrenceFields_(sheet, columnMap, ticket) {
  if (!ticket || !ticket.sheetRow) return;
  const recurrenceIndex = resolveColumnIndex_(columnMap, "recurrence");
  const recurrenceNextIndex = resolveColumnIndex_(columnMap, "recurrenceNext");
  if (recurrenceIndex >= 0) {
    sheet.getRange(ticket.sheetRow, recurrenceIndex + 1).setValue("");
  }
  if (recurrenceNextIndex >= 0) {
    sheet.getRange(ticket.sheetRow, recurrenceNextIndex + 1).setValue("");
  }
  ticket.Recurrence = "";
  ticket.RecurrenceNext = "";
}

function writeTicketRecurrenceFields_(sheet, columnMap, ticket, recurrence, recurrenceNext) {
  if (!ticket || !ticket.sheetRow) return;
  const normalized = normalizeRecurrenceValue_(recurrence);
  const nextKey = sheetDateKey_(recurrenceNext);
  const recurrenceIndex = resolveColumnIndex_(columnMap, "recurrence");
  const recurrenceNextIndex = resolveColumnIndex_(columnMap, "recurrenceNext");
  if (recurrenceIndex >= 0) {
    sheet.getRange(ticket.sheetRow, recurrenceIndex + 1).setValue(normalized);
  }
  if (recurrenceNextIndex >= 0) {
    sheet.getRange(ticket.sheetRow, recurrenceNextIndex + 1).setValue(nextKey ? toSheetDate_(nextKey) : "");
  }
  ticket.Recurrence = normalized;
  ticket.RecurrenceNext = nextKey || "";
}

function appendRecurringInstanceRow_(sheet, columnMap, template, periodKey, nextRecurrenceKey, seriesRootId) {
  const sheetInfo = getTasksSheetHeaders_(sheet);
  const templateStart = sheetDateKey_(template["Start date"]);
  const templateEnd = sheetDateKey_(template["End date"]);
  const spanDays = daySpanBetweenKeys_(templateStart, templateEnd);
  const childStart = sheetDateKey_(periodKey);
  const childEnd = spanDays > 0 ? addDaysToDateKey_(childStart, spanDays) : "";
  // Every generated recurring instance gets today's date as Milestone.
  const childMilestone = todaySheetDateKey_();
  const notes = stripScreenshotMetadata_(template.Notes || template.Remarks || "");
  // Inherit recurrence onto the new ticket so the edit form shows Recurring checked
  // and unchecking that ticket stops the series (chain handoff from the prior head).
  const recurrence = normalizeRecurrenceValue_(template.Recurrence || template.recurrence || "");
  const recurrenceNext = sheetDateKey_(nextRecurrenceKey);
  // Prefer stable series root for ParentId so period dedupe works after handoff.
  const parentId = String(seriesRootId || template.ticketId || "").trim();
  const fields = {
    task: template.Task || "",
    priority: template.Priority || lookupSeriesPriority_([template], template) || "",
    owner: String(template.Owner || "").trim(),
    raisedBy: template["Raised By"] || "",
    status: "Not started",
    type: template.Type || "",
    startDate: toSheetDate_(childStart),
    endDate: childEnd ? toSheetDate_(childEnd) : "",
    milestone: toSheetDate_(childMilestone),
    notes: notes,
    bhanuList: template["Bhanu List"] || "",
    parentSheetRow: Number(template.parentSheetRow || template["Parent Sheet Row"]) || "",
    ticketId: createTicketId_(),
    recurrence: recurrence,
    recurrenceNext: recurrenceNext ? toSheetDate_(recurrenceNext) : "",
    recurrenceParentId: parentId,
    company: normalizeCompany_(template.Company || template.company || ""),
    assignees: normalizeAssigneesValue_(template.Assignees || template.assignees || template.Owner || "")
  };
  inheritCompanyFromParent_(sheet, columnMap, fields);

  const lastCol = Math.max(
    sheetInfo.lastColumn,
    resolveColumnIndex_(columnMap, "recurrenceParentId") + 1,
    resolveColumnIndex_(columnMap, "assignees") + 1,
    COLUMN_FALLBACK_INDICES_.ticketId + 1
  );
  const row = new Array(lastCol).fill("");
  applyTicketFieldsToRow_(row, columnMap, fields);
  sheet.appendRow(row);
  const sheetRow = sheet.getLastRow();
  writeOwnerCell_(sheet, sheetRow, columnMap, fields.owner);
  writeAssigneesCell_(sheet, sheetRow, columnMap, fields.assignees, fields.owner);
  return {
    sheetRow: sheetRow,
    ticketId: fields.ticketId,
    startDate: childStart,
    recurrence: recurrence,
    recurrenceNext: recurrenceNext || "",
    Task: fields.task,
    Type: fields.type,
    Owner: fields.owner,
    Assignees: fields.assignees || fields.owner,
    Status: fields.status,
    "Start date": childStart,
    "End date": childEnd,
    Milestone: childMilestone,
    Recurrence: recurrence,
    RecurrenceNext: recurrenceNext || "",
    RecurrenceParentId: fields.recurrenceParentId,
    Company: fields.company || ""
  };
}

/**
 * Time-driven handler: create due recurring tickets and hand off Recurrence
 * to the newest ticket (chain). LockService-safe; soft-deleted heads skip.
 * Does not append when a series child or a loose task+day+owner match already
 * exists for that period. Soft-deletes open twins (blank Recurrence row, same
 * Ticket ID retries) before and after spawn.
 */
function processRecurringTickets() {
  const lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    lockAcquired = lock.tryLock(WRITE_LOCK_WAIT_MS_);
    if (!lockAcquired) {
      Logger.log("processRecurringTickets: could not acquire lock");
      return { ok: false, error: "locked" };
    }

    invalidateTasksHeaderCache_();
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
    if (!sheet) {
      return { ok: false, error: "Tasks sheet missing" };
    }

    const columnMap = ensureTasksColumns_(sheet);
    const recurrenceIndex = resolveColumnIndex_(columnMap, "recurrence");
    const recurrenceNextIndex = resolveColumnIndex_(columnMap, "recurrenceNext");
    if (recurrenceIndex < 0 || recurrenceNextIndex < 0) {
      return { ok: false, error: "Recurrence columns missing" };
    }

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return { ok: true, created: 0 };
    }

    const sheetInfo = getTasksSheetHeaders_(sheet);
    const values = sheet.getRange(2, 1, lastRow, sheetInfo.lastColumn).getValues();
    const tickets = [];
    for (let i = 0; i < values.length; i++) {
      tickets.push(rowToTicket_(values[i], columnMap, i + 2));
    }

    // Remove open twins before spawning another row (series, loose task+day, same Ticket ID).
    let deduped = dedupeDuplicateOpenOccurrences_(sheet, columnMap, tickets);
    // Fix split heads (old head still Recurrence-set + child blank) before spawn.
    let repaired = repairRecurringSeriesHeads_(sheet, columnMap, tickets);

    const todayKey = todaySheetDateKey_();
    let created = 0;
    let advanced = 0;
    let handedOff = 0;
    const reservedPeriods = {};

    for (let i = 0; i < tickets.length; i++) {
      let active = tickets[i];
      if (!isRecurringTemplateActive_(active)) continue;
      if (!String(active.ticketId || "").trim()) {
        // Ensure series heads have a stable id for child linking.
        const newId = createTicketId_();
        const ticketIdIndex = resolveColumnIndex_(columnMap, "ticketId");
        if (ticketIdIndex >= 0) {
          sheet.getRange(active.sheetRow, ticketIdIndex + 1).setValue(newId);
          active.ticketId = newId;
          values[i][ticketIdIndex] = newId;
        }
      }

      let nextKey = sheetDateKey_(active.RecurrenceNext)
        || advanceRecurrenceDateKey_(
          sheetDateKey_(active["Start date"]) || todayKey,
          active.Recurrence
        );
      let catchUps = 0;

      while (nextKey && nextKey <= todayKey && catchUps < RECURRING_CATCH_UP_PER_TEMPLATE_) {
        if (!isRecurringTemplateActive_(active)) break;

        const recurrenceValue = normalizeRecurrenceValue_(active.Recurrence || active.recurrence || "");
        nextKey = snapRecurrenceNextToSchedule_(nextKey, recurrenceValue);
        if (!nextKey || nextKey > todayKey) break;
        const followingNext = advanceRecurrenceDateKey_(nextKey, recurrenceValue);
        const byId = buildTicketIdMap_(tickets);
        const seriesRootId = resolveRecurringSeriesRootId_(active, byId)
          || String(active.ticketId || "").trim();

        // Head already represents this period — bump RecurrenceNext, do not spawn a twin.
        if (ticketMatchesOccurrenceDay_(active, nextKey)) {
          rememberReservedPeriod_(reservedPeriods, active, nextKey, seriesRootId);
          if (sheetDateKey_(active.RecurrenceNext) !== followingNext) {
            writeTicketRecurrenceFields_(
              sheet,
              columnMap,
              active,
              recurrenceValue,
              followingNext
            );
          }
          nextKey = followingNext;
          catchUps += 1;
          advanced += 1;
          continue;
        }

        const existingChild = findRecurringChildForPeriod_(tickets, active, nextKey)
          || findOpenOccurrenceByTaskAndStart_(tickets, active, nextKey)
          || findOpenSeriesOccurrence_(tickets, active);
        const parentId = seriesRootId;

        if (!existingChild && periodAlreadyReserved_(reservedPeriods, active, nextKey, seriesRootId)) {
          nextKey = followingNext;
          catchUps += 1;
          advanced += 1;
          continue;
        }
        rememberReservedPeriod_(reservedPeriods, active, nextKey, seriesRootId);

        if (existingChild && isOpenOccurrenceCandidate_(existingChild)
          && !ticketMatchesOccurrenceDay_(existingChild, nextKey)) {
          carryForwardOpenSeriesOccurrence_(sheet, columnMap, existingChild, nextKey, tickets);
        }

        if (!existingChild) {
          if (!String(active.Priority || "").trim()) {
            active.Priority = lookupSeriesPriority_(tickets, active);
          }
          const child = appendRecurringInstanceRow_(
            sheet,
            columnMap,
            active,
            nextKey,
            followingNext,
            seriesRootId
          );
          clearTicketRecurrenceFields_(sheet, columnMap, active);
          tickets.push(child);
          active = child;
          created += 1;
          handedOff += 1;
        } else {
          // Legacy children were spawned without Recurrence — hand the series
          // onto that row so the edit form shows Recurring checked.
          if (!normalizeRecurrenceValue_(existingChild.Recurrence || existingChild.recurrence || "")) {
            writeTicketRecurrenceFields_(
              sheet,
              columnMap,
              existingChild,
              recurrenceValue,
              followingNext
            );
            handedOff += 1;
          } else if (
            String(active.ticketId || "").trim() !== String(existingChild.ticketId || "").trim()
            && sheetDateKey_(existingChild.RecurrenceNext) !== followingNext
          ) {
            // Keep the surviving head's next date current when consolidating.
            writeTicketRecurrenceFields_(
              sheet,
              columnMap,
              existingChild,
              normalizeRecurrenceValue_(existingChild.Recurrence || recurrenceValue),
              followingNext
            );
          }
          if (String(active.ticketId || "").trim() !== String(existingChild.ticketId || "").trim()) {
            clearTicketRecurrenceFields_(sheet, columnMap, active);
            handedOff += 1;
          }
          active = existingChild;
        }

        // Keep parent link populated for lineage when we upgraded a legacy child.
        if (active && parentId && !String(active.RecurrenceParentId || "").trim()
          && String(active.ticketId || "").trim() !== parentId) {
          const parentIdIndex = resolveColumnIndex_(columnMap, "recurrenceParentId");
          if (parentIdIndex >= 0 && active.sheetRow) {
            sheet.getRange(active.sheetRow, parentIdIndex + 1).setValue(parentId);
            active.RecurrenceParentId = parentId;
          }
        }

        nextKey = sheetDateKey_(active.RecurrenceNext) || followingNext;
        catchUps += 1;
        advanced += 1;
      }

      if (
        isRecurringTemplateActive_(active)
        && nextKey
        && sheetDateKey_(active.RecurrenceNext) !== nextKey
      ) {
        sheet.getRange(active.sheetRow, recurrenceNextIndex + 1).setValue(toSheetDate_(nextKey));
        active.RecurrenceNext = nextKey;
      }
    }

    deduped += dedupeDuplicateOpenOccurrences_(sheet, columnMap, tickets);
    repaired += repairRecurringSeriesHeads_(sheet, columnMap, tickets);

    Logger.log(
      "processRecurringTickets created=" + created
      + " advanced=" + advanced
      + " handedOff=" + handedOff
      + " repaired=" + repaired
      + " deduped=" + deduped
    );
    return {
      ok: true,
      created: created,
      advanced: advanced,
      handedOff: handedOff,
      repaired: repaired,
      deduped: deduped
    };
  } finally {
    releaseWriteLock_(lock, lockAcquired);
  }
}

/**
 * One-time cleanup, run from the editor. Preview first: logs which older open
 * copies of each recurring task would be removed. Changes nothing.
 */
function previewOlderOpenRecurringCopies() {
  return cleanupOlderOpenRecurringCopies_(false);
}

/**
 * One-time cleanup, run from the editor. For each recurring task (same Task +
 * Owner, part of a series), keeps the newest open copy and soft-deletes the
 * older open copies (Status = Deleted, row hidden). Completed rows are untouched.
 */
function cleanupOlderOpenRecurringCopies() {
  return cleanupOlderOpenRecurringCopies_(true);
}

function cleanupOlderOpenRecurringCopies_(apply) {
  const lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    lockAcquired = lock.tryLock(WRITE_LOCK_WAIT_MS_);
    if (!lockAcquired) {
      Logger.log("Could not acquire lock. Try again in a minute.");
      return { ok: false, error: "locked" };
    }

    invalidateTasksHeaderCache_();
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
    if (!sheet) return { ok: false, error: "Tasks sheet missing" };
    const columnMap = ensureTasksColumns_(sheet);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return { ok: true, removed: 0 };

    const sheetInfo = getTasksSheetHeaders_(sheet);
    const values = sheet.getRange(2, 1, lastRow - 1, sheetInfo.lastColumn).getValues();
    const tickets = [];
    for (let i = 0; i < values.length; i++) {
      tickets.push(rowToTicket_(values[i], columnMap, i + 2));
    }

    const groups = {};
    for (let i = 0; i < tickets.length; i++) {
      const ticket = tickets[i];
      if (!isOpenOccurrenceCandidate_(ticket)) continue;
      const taskKey = normalizeLooseIdentity_(ticket.Task);
      if (!taskKey) continue;
      const key = taskKey + "\n" + normalizeLooseIdentity_(ticket.Owner);
      if (!groups[key]) groups[key] = [];
      groups[key].push(ticket);
    }

    let removed = 0;
    let seriesCount = 0;
    const keys = Object.keys(groups);
    for (let g = 0; g < keys.length; g++) {
      const members = groups[keys[g]];
      if (!members || members.length < 2) continue;
      const sample = members[0];
      const seriesLinked = members.some(function(member) {
        return ticketHasRecurrenceValue_(member) || String(member.RecurrenceParentId || "").trim();
      }) || lookupSeriesRecurrence_(tickets, normalizeLooseIdentity_(sample.Task), normalizeLooseIdentity_(sample.Owner));
      if (!seriesLinked) continue;

      const heads = members.filter(ticketHasRecurrenceValue_);
      const pool = (heads.length ? heads : members).slice().sort(compareRecurringOccurrenceNewestFirst_);
      const keeper = pool[0];
      seriesCount += 1;
      Logger.log("Keep row " + keeper.sheetRow + ": " + keeper.Task + " (" + keeper.Owner + ")");

      for (let m = 0; m < members.length; m++) {
        const member = members[m];
        if (member === keeper) continue;
        Logger.log((apply ? "  Removed row " : "  Would remove row ") + member.sheetRow
          + " (start " + (calendarDayKey_(member["Start date"]) || "?") + ")");
        if (apply && softDeleteDuplicateOccurrence_(sheet, columnMap, member)) removed += 1;
        if (!apply) removed += 1;
      }
    }

    if (apply) {
      repairRecurringSeriesHeads_(sheet, columnMap, tickets);
      SpreadsheetApp.flush();
    }
    const summary = (apply ? "Removed " : "Would remove ") + removed
      + " older open copies across " + seriesCount + " recurring tasks.";
    Logger.log(summary);
    return { ok: true, removed: removed, series: seriesCount, applied: Boolean(apply) };
  } finally {
    releaseWriteLock_(lock, lockAcquired);
  }
}

/* =====================================================
   OPEN MILESTONE ROLLOVER
   Yesterday-only: when the calendar day ends, bump Milestone to today ONLY for
   open tickets whose Milestone was exactly yesterday. Older historical
   milestones are never changed. Closed/deleted tickets are never changed.
   Hourly time-driven trigger. No client-side mass bump on refresh.
===================================================== */

function isOpenTicketForMilestoneRollover_(ticket) {
  if (!ticket) return false;
  if (isSoftDeletedStatus_(ticket.Status)) return false;
  if (isCompletedStatus(ticket.Status)) return false;
  return true;
}

function ensureMilestoneRolloverTrigger_() {
  try {
    const existing = ScriptApp.getProjectTriggers().some(function(trigger) {
      return trigger.getHandlerFunction() === MILESTONE_ROLLOVER_HANDLER_;
    });
    if (existing) {
      return { ok: true, created: false };
    }
    ScriptApp.newTrigger(MILESTONE_ROLLOVER_HANDLER_)
      .timeBased()
      .everyHours(1)
      .create();
    return { ok: true, created: true };
  } catch (error) {
    Logger.log("ensureMilestoneRolloverTrigger_ failed: " + error);
    return { ok: false, created: false, error: String(error && error.message || error) };
  }
}

/**
 * Manual / menu entry: create the hourly open-milestone rollover trigger if missing.
 */
function setupMilestoneRolloverTrigger() {
  const result = ensureMilestoneRolloverTrigger_();
  SpreadsheetApp.getActiveSpreadsheet().toast(
    result.created
      ? "Milestone rollover trigger created (hourly)."
      : "Milestone rollover trigger already exists.",
    "Tarmal IT",
    6
  );
  return result;
}

/**
 * Time-driven handler: when a calendar day ends, roll Milestone to today ONLY for
 * open tickets whose Milestone was that ending day (yesterdayKey). Does not bump
 * older historical milestones.
 */
function processOpenMilestoneRollover() {
  const lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    lockAcquired = lock.tryLock(WRITE_LOCK_WAIT_MS_);
    if (!lockAcquired) {
      Logger.log("processOpenMilestoneRollover: could not acquire lock");
      return { ok: false, error: "locked" };
    }

    invalidateTasksHeaderCache_();
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TASKS_SHEET);
    if (!sheet) {
      return { ok: false, error: "Tasks sheet missing" };
    }

    const columnMap = ensureTasksColumns_(sheet);
    const milestoneIndex = resolveColumnIndex_(columnMap, "milestone");
    if (milestoneIndex < 0) {
      return { ok: false, error: "Milestone column missing" };
    }

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return { ok: true, updated: 0 };
    }

    const sheetInfo = getTasksSheetHeaders_(sheet);
    const values = sheet.getRange(2, 1, lastRow, sheetInfo.lastColumn).getValues();
    const todayKey = todaySheetDateKey_();
    const todayDate = parseSheetDateKey_(todayKey);
    if (!todayDate) {
      return { ok: false, error: "invalid today key" };
    }
    const yesterdayDate = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() - 1);
    const yesterdayKey = formatDateKeyFromDate_(yesterdayDate);
    let updated = 0;

    for (let i = 0; i < values.length; i++) {
      const ticket = rowToTicket_(values[i], columnMap, i + 2);
      if (!isOpenTicketForMilestoneRollover_(ticket)) continue;

      const milestoneKey = sheetDateKey_(ticket.Milestone);
      if (!milestoneKey || !/^\d{4}-\d{2}-\d{2}$/.test(milestoneKey)) continue;
      // Only the day that just ended — never all historical past milestones.
      if (milestoneKey !== yesterdayKey) continue;

      sheet.getRange(ticket.sheetRow, milestoneIndex + 1).setValue(toSheetDate_(todayKey));
      updated += 1;
    }

    Logger.log(
      "processOpenMilestoneRollover updated=" + updated
      + " today=" + todayKey
      + " yesterday=" + yesterdayKey
    );
    return { ok: true, updated: updated, today: todayKey, yesterday: yesterdayKey };
  } finally {
    releaseWriteLock_(lock, lockAcquired);
  }
}

/**
 * One-time restore after a bad mass Milestone overwrite.
 * Does NOT invent dates. Reads sheet "MilestoneRestore" with headers:
 *   sheetRow | Milestone
 * optional: Task | Start date (used only when sheetRow is blank — exact Task+Start match)
 * Paste rows from a Version history copy of Tasks (pre-overwrite), then run this.
 */
function restoreMilestonesFromRestoreSheet() {
  const lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    lockAcquired = lock.tryLock(WRITE_LOCK_WAIT_MS_);
    if (!lockAcquired) {
      SpreadsheetApp.getActiveSpreadsheet().toast("Could not acquire lock. Try again.", "Milestone restore", 6);
      return { ok: false, error: "locked" };
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const restoreSheet = ss.getSheetByName("MilestoneRestore");
    if (!restoreSheet) {
      ss.toast(
        "Create a sheet named MilestoneRestore with columns sheetRow, Milestone (optional Task, Start date).",
        "Milestone restore",
        10
      );
      return { ok: false, error: "MilestoneRestore sheet missing" };
    }

    const tasksSheet = ss.getSheetByName(TASKS_SHEET);
    if (!tasksSheet) {
      return { ok: false, error: "Tasks sheet missing" };
    }

    const columnMap = ensureTasksColumns_(tasksSheet);
    const milestoneIndex = resolveColumnIndex_(columnMap, "milestone");
    if (milestoneIndex < 0) {
      return { ok: false, error: "Milestone column missing" };
    }

    const restoreValues = restoreSheet.getDataRange().getValues();
    if (restoreValues.length < 2) {
      ss.toast("MilestoneRestore has no data rows.", "Milestone restore", 6);
      return { ok: false, error: "empty restore sheet" };
    }

    const restoreHeaders = restoreValues[0].map(function(h) {
      return String(h || "").trim().toLowerCase();
    });
    const colSheetRow = restoreHeaders.indexOf("sheetrow");
    const colMilestone = restoreHeaders.indexOf("milestone");
    const colTask = restoreHeaders.indexOf("task");
    const colStart = restoreHeaders.indexOf("start date");
    if (colMilestone < 0) {
      ss.toast("MilestoneRestore needs a Milestone column.", "Milestone restore", 8);
      return { ok: false, error: "Milestone column missing on restore sheet" };
    }

    const tasksInfo = getTasksSheetHeaders_(tasksSheet);
    const taskValues = tasksSheet.getRange(2, 1, tasksSheet.getLastRow(), tasksInfo.lastColumn).getValues();
    const taskByRow = {};
    const taskByKey = {};
    for (let i = 0; i < taskValues.length; i++) {
      const ticket = rowToTicket_(taskValues[i], columnMap, i + 2);
      taskByRow[ticket.sheetRow] = ticket;
      const key = String(ticket.Task || "").trim().toLowerCase()
        + "|"
        + (sheetDateKey_(ticket["Start date"]) || "");
      if (key !== "|") taskByKey[key] = ticket;
    }

    let updated = 0;
    let skipped = 0;
    for (let r = 1; r < restoreValues.length; r++) {
      const row = restoreValues[r];
      const milestoneRaw = row[colMilestone];
      const milestoneKey = sheetDateKey_(milestoneRaw);
      if (!milestoneKey || !/^\d{4}-\d{2}-\d{2}$/.test(milestoneKey)) {
        skipped += 1;
        continue;
      }

      let target = null;
      const sheetRowNum = colSheetRow >= 0 ? Number(row[colSheetRow]) : NaN;
      if (Number.isFinite(sheetRowNum) && sheetRowNum >= 2) {
        target = taskByRow[sheetRowNum] || null;
      }
      if (!target && colTask >= 0) {
        const taskName = String(row[colTask] || "").trim().toLowerCase();
        const startKey = colStart >= 0 ? (sheetDateKey_(row[colStart]) || "") : "";
        target = taskByKey[taskName + "|" + startKey] || null;
      }
      if (!target || !target.sheetRow) {
        skipped += 1;
        continue;
      }

      tasksSheet.getRange(target.sheetRow, milestoneIndex + 1).setValue(toSheetDate_(milestoneKey));
      updated += 1;
    }

    const msg = "Restored " + updated + " milestone(s); skipped " + skipped + ".";
    Logger.log("restoreMilestonesFromRestoreSheet " + msg);
    ss.toast(msg, "Milestone restore", 8);
    return { ok: true, updated: updated, skipped: skipped };
  } finally {
    releaseWriteLock_(lock, lockAcquired);
  }
}

/**
 * Read-only external sign-in. Returns a response only for verifyExternalLogin
 * so every other POST keeps the existing parser and write lock.
 */
function routeVerifyExternalLogin_(e) {
  var raw = (e && e.postData && e.postData.contents != null)
    ? String(e.postData.contents).replace(/^\uFEFF/, "")
    : "";
  if (!raw || raw.indexOf("verifyExternalLogin") === -1) return null;

  var data;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    return null;
  }
  if (!data || data.action !== "verifyExternalLogin") return null;

  try {
    return buildResponse_(verifyExternalLogin_(data), e);
  } catch (error) {
    Logger.log(error);
    return buildResponse_({ ok: false, error: "Sign-in could not be verified." }, e);
  }
}

/**
 * Validate a Google or Microsoft ID token, then match its email to UserMaster.
 * Reads the sheet only. Does not insert, update, or delete.
 * Returns { ok, user, email, manager } or { ok: false }.
 */
function verifyExternalLogin_(data) {
  var provider = String(data && data.provider || "").trim().toLowerCase();
  var idToken = String(data && data.idToken || "").trim();
  if (provider !== "google" && provider !== "microsoft") {
    return { ok: false, error: "Unsupported sign-in provider." };
  }
  if (!idToken || idToken.length > 8000 || idToken.split(".").length !== 3) {
    return { ok: false, error: "Sign-in token was missing or invalid." };
  }

  var clientId = provider === "google"
    ? String(EXTERNAL_LOGIN_GOOGLE_CLIENT_ID || "").trim()
    : String(EXTERNAL_LOGIN_MICROSOFT_CLIENT_ID || "").trim();
  if (!clientId) {
    return {
      ok: false,
      error: provider === "google"
        ? "Google sign-in is not configured on the server yet."
        : "Microsoft sign-in is not configured on the server yet."
    };
  }

  var email = "";
  try {
    var payload = provider === "google"
      ? verifyGoogleIdToken_(idToken, clientId)
      : verifyMicrosoftIdToken_(idToken, clientId);
    email = provider === "google"
      ? emailFromGooglePayload_(payload)
      : emailFromMicrosoftPayload_(payload);
  } catch (error) {
    Logger.log("verifyExternalLogin " + provider + " failed: " + (error && error.message ? error.message : error));
    return {
      ok: false,
      error: provider === "google"
        ? "Google sign-in could not be verified."
        : "Microsoft sign-in could not be verified."
    };
  }

  var entry = findUserMasterByEmail_(email);
  if (!entry) {
    return { ok: false, error: "This account is not in UserMaster. Ask IT to add you." };
  }

  return {
    ok: true,
    user: entry.user,
    email: entry.email,
    manager: entry.manager || ""
  };
}

/**
 * Run from the Apps Script editor to grant the external-request permission
 * and check the Microsoft sign-in setup. Read-only.
 */
function testExternalLoginSetup() {
  var tenantId = String(EXTERNAL_LOGIN_MICROSOFT_TENANT_ID || "").trim().toLowerCase();
  var clientId = String(EXTERNAL_LOGIN_MICROSOFT_CLIENT_ID || "").trim();
  Logger.log("Microsoft client ID set: " + (clientId ? "yes (" + clientId + ")" : "NO"));
  Logger.log("Microsoft tenant ID set: " + (tenantId ? "yes (" + tenantId + ")" : "NO"));
  var keysUrl = tenantId
    ? "https://login.microsoftonline.com/" + tenantId + "/discovery/v2.0/keys"
    : "https://login.microsoftonline.com/common/discovery/v2.0/keys";
  try {
    var jwks = fetchJsonCached_(keysUrl, true);
    Logger.log("Microsoft signing keys loaded: " + (jwks && jwks.keys ? jwks.keys.length : 0));
  } catch (error) {
    Logger.log("Microsoft signing keys FAILED: " + (error && error.message ? error.message : error));
  }
  var rows = readUserMaster_();
  Logger.log("UserMaster rows: " + rows.length);
  rows.forEach(function(row) {
    Logger.log("  " + row.user + " <" + (row.email || "no email") + ">");
  });
}

function findUserMasterByEmail_(email) {
  var needle = String(email || "").trim().toLowerCase();
  if (!needle) return null;
  var rows = readUserMaster_();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].email || "").trim().toLowerCase() === needle) return rows[i];
  }
  return null;
}

function verifyGoogleIdToken_(idToken, clientId) {
  var payload = verifyRs256IdToken_(idToken, [
    "https://www.googleapis.com/oauth2/v3/certs"
  ]);
  var iss = String(payload.iss || "");
  if (iss !== "accounts.google.com" && iss !== "https://accounts.google.com") {
    throw new Error("Unexpected Google issuer");
  }
  if (!audienceMatches_(payload.aud, clientId)) throw new Error("Unexpected Google audience");
  if (!tokenTimeValid_(payload)) throw new Error("Google token is expired");
  return payload;
}

function verifyMicrosoftIdToken_(idToken, clientId) {
  var tenantId = String(EXTERNAL_LOGIN_MICROSOFT_TENANT_ID || "").trim().toLowerCase();
  if (tenantId) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(tenantId)) {
      throw new Error("EXTERNAL_LOGIN_MICROSOFT_TENANT_ID must be the Directory (tenant) ID GUID");
    }
    var tenantPayload = verifyRs256IdToken_(idToken, [
      "https://login.microsoftonline.com/" + tenantId + "/discovery/v2.0/keys"
    ]);
    if (String(tenantPayload.tid || "").toLowerCase() !== tenantId) {
      throw new Error("Unexpected Microsoft tenant");
    }
    if (String(tenantPayload.iss || "").toLowerCase() !== "https://login.microsoftonline.com/" + tenantId + "/v2.0") {
      throw new Error("Unexpected Microsoft issuer");
    }
    if (!audienceMatches_(tenantPayload.aud, clientId)) throw new Error("Unexpected Microsoft audience");
    if (!tokenTimeValid_(tenantPayload)) throw new Error("Microsoft token is expired");
    return tenantPayload;
  }

  var payload = verifyRs256IdToken_(idToken, [
    "https://login.microsoftonline.com/common/discovery/v2.0/keys",
    "https://login.microsoftonline.com/organizations/discovery/v2.0/keys",
    "https://login.microsoftonline.com/consumers/discovery/v2.0/keys"
  ]);
  if (!/^https:\/\/login\.microsoftonline\.com\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\/v2\.0$/.test(String(payload.iss || ""))) {
    throw new Error("Unexpected Microsoft issuer");
  }
  if (!audienceMatches_(payload.aud, clientId)) throw new Error("Unexpected Microsoft audience");
  if (!tokenTimeValid_(payload)) throw new Error("Microsoft token is expired");
  return payload;
}

function emailFromGooglePayload_(payload) {
  var verified = payload && payload.email_verified;
  if (verified !== true && String(verified).toLowerCase() !== "true") {
    throw new Error("Google email is not verified");
  }
  var email = String(payload.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Google token has no email");
  return email;
}

function emailFromMicrosoftPayload_(payload) {
  // email is preferred. Microsoft omits it on some accounts and puts the
  // address in preferred_username or upn instead.
  var candidates = [
    payload && payload.email,
    payload && payload.preferred_username,
    payload && payload.upn
  ];
  for (var i = 0; i < candidates.length; i++) {
    var value = String(candidates[i] || "").trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return value;
  }
  throw new Error("Microsoft token has no email");
}

function audienceMatches_(aud, clientId) {
  var expected = String(clientId || "");
  if (!expected) return false;
  if (Array.isArray(aud)) {
    for (var i = 0; i < aud.length; i++) {
      if (String(aud[i]) === expected) return true;
    }
    return false;
  }
  return String(aud || "") === expected;
}

function tokenTimeValid_(payload) {
  var now = Math.floor(Date.now() / 1000);
  var exp = Number(payload && payload.exp);
  if (!exp || exp < now - 120) return false;
  if (payload && payload.nbf != null && payload.nbf !== "") {
    var nbf = Number(payload.nbf);
    if (nbf && nbf > now + 120) return false;
  }
  return true;
}

function verifyRs256IdToken_(idToken, jwksUrls) {
  var parts = String(idToken || "").split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new Error("Malformed token");
  }
  var header = decodeJwtSegment_(parts[0]);
  if (!header || header.alg !== "RS256" || !header.kid) {
    throw new Error("Unexpected token algorithm");
  }
  var payload = decodeJwtSegment_(parts[1]);
  if (!payload || typeof payload !== "object") throw new Error("Malformed token payload");
  var jwk = findJwkFromUrls_(jwksUrls, String(header.kid));
  if (!jwk || !jwk.n || !jwk.e) throw new Error("Signing key was not found");
  var digest = sha256Bytes_(parts[0] + "." + parts[1]);
  var signature = base64UrlToBytes_(parts[2]);
  if (!verifyPkcs1Sha256_(signature, jwk.n, jwk.e, digest)) {
    throw new Error("Token signature was rejected");
  }
  return payload;
}

function findJwkFromUrls_(urls, kid) {
  var list = Array.isArray(urls) ? urls : [];
  var i;
  var key;
  for (i = 0; i < list.length; i++) {
    key = findJwk_(fetchJsonCached_(list[i], false), kid);
    if (key) return key;
  }
  for (i = 0; i < list.length; i++) {
    key = findJwk_(fetchJsonCached_(list[i], true), kid);
    if (key) return key;
  }
  return null;
}

function findJwk_(jwks, kid) {
  var keys = jwks && jwks.keys ? jwks.keys : [];
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    if (!key || key.kid !== kid) continue;
    if (key.kty && key.kty !== "RSA") continue;
    if (key.alg && key.alg !== "RS256") continue;
    return key;
  }
  return null;
}

function fetchJsonCached_(url, bypassCache) {
  var allowed = {
    "https://www.googleapis.com/oauth2/v3/certs": true,
    "https://login.microsoftonline.com/common/discovery/v2.0/keys": true,
    "https://login.microsoftonline.com/organizations/discovery/v2.0/keys": true,
    "https://login.microsoftonline.com/consumers/discovery/v2.0/keys": true
  };
  var tenantId = String(EXTERNAL_LOGIN_MICROSOFT_TENANT_ID || "").trim().toLowerCase();
  if (tenantId) {
    allowed["https://login.microsoftonline.com/" + tenantId + "/discovery/v2.0/keys"] = true;
  }
  if (!allowed[url]) throw new Error("Unexpected signing-key URL");

  var cache = CacheService.getScriptCache();
  var cacheKey = "ext-jwks-" + url;
  if (!bypassCache) {
    try {
      var cached = cache.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (error) {
      Logger.log(error);
    }
  }

  var response = UrlFetchApp.fetch(url, {
    muteHttpExceptions: true,
    followRedirects: true
  });
  var code = response.getResponseCode();
  var text = response.getContentText() || "";
  if (code !== 200 || !text) throw new Error("Signing keys request failed");
  var parsed = JSON.parse(text);
  try {
    if (text.length < 90000) cache.put(cacheKey, text, 3600);
  } catch (putError) {
    Logger.log(putError);
  }
  return parsed;
}

function decodeJwtSegment_(segment) {
  var bytes = base64UrlToBytes_(segment);
  return JSON.parse(Utilities.newBlob(bytes).getDataAsString("UTF-8"));
}

function sha256Bytes_(text) {
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(text),
    Utilities.Charset.UTF_8
  );
  var out = [];
  for (var i = 0; i < digest.length; i++) out.push(digest[i] & 255);
  return out;
}

function base64UrlToBytes_(input) {
  var s = String(input || "").replace(/-/g, "+").replace(/_/g, "/").replace(/\s/g, "");
  if (!s || /[^A-Za-z0-9+/=]/.test(s)) throw new Error("Invalid token encoding");
  var pad = s.length % 4;
  if (pad === 1) throw new Error("Invalid token encoding");
  if (pad) s += "====".slice(pad);
  var decoded = Utilities.base64Decode(s);
  var out = [];
  for (var i = 0; i < decoded.length; i++) out.push(decoded[i] & 255);
  return out;
}

// Apps Script rejects BigInt literals such as 0n. RS256 math uses 24-bit limbs
// so every product stays inside a JavaScript safe integer.
var RSA_LIMB_BASE_ = 16777216;

function rsaTrim_(a) {
  var end = a.length;
  while (end > 1 && a[end - 1] === 0) end--;
  if (end === a.length) return a;
  var out = [];
  for (var i = 0; i < end; i++) out.push(a[i]);
  return out;
}

function rsaIsZero_(a) {
  var i;
  for (i = 0; i < a.length; i++) {
    if (a[i]) return false;
  }
  return true;
}

function rsaCompare_(a, b) {
  var aa = rsaTrim_(a);
  var bb = rsaTrim_(b);
  if (aa.length !== bb.length) return aa.length > bb.length ? 1 : -1;
  var i;
  for (i = aa.length - 1; i >= 0; i--) {
    if (aa[i] !== bb[i]) return aa[i] > bb[i] ? 1 : -1;
  }
  return 0;
}

function rsaBitLength_(a) {
  a = rsaTrim_(a);
  if (rsaIsZero_(a)) return 0;
  var top = a[a.length - 1];
  var bits = (a.length - 1) * 24;
  while (top > 0) {
    bits++;
    top = Math.floor(top / 2);
  }
  return bits;
}

function bytesToRsa_(bytes) {
  var limbs = [];
  var acc = 0;
  var bits = 0;
  var i;
  for (i = bytes.length - 1; i >= 0; i--) {
    acc += (bytes[i] & 255) * (bits === 0 ? 1 : bits === 8 ? 256 : 65536);
    bits += 8;
    if (bits === 24) {
      limbs.push(acc);
      acc = 0;
      bits = 0;
    }
  }
  if (bits) limbs.push(acc);
  if (!limbs.length) limbs.push(0);
  return rsaTrim_(limbs);
}

function rsaToFixedBytes_(value, length) {
  if (!length || length < 1) return null;
  var limbs = rsaTrim_(value);
  var bytes = [];
  var i;
  for (i = 0; i < limbs.length; i++) {
    var limb = limbs[i];
    bytes.push(limb % 256);
    bytes.push(Math.floor(limb / 256) % 256);
    bytes.push(Math.floor(limb / 65536) % 256);
  }
  while (bytes.length > 1 && bytes[bytes.length - 1] === 0) bytes.pop();
  if (bytes.length > length) return null;
  while (bytes.length < length) bytes.push(0);
  bytes.reverse();
  return bytes;
}

function rsaSub_(a, b) {
  var out = [];
  var borrow = 0;
  var i;
  for (i = 0; i < a.length; i++) {
    var bv = i < b.length ? b[i] : 0;
    var v = a[i] - bv - borrow;
    if (v < 0) {
      v += RSA_LIMB_BASE_;
      borrow = 1;
    } else {
      borrow = 0;
    }
    out.push(v);
  }
  return rsaTrim_(out);
}

function rsaMul_(a, b) {
  a = rsaTrim_(a);
  b = rsaTrim_(b);
  if (rsaIsZero_(a) || rsaIsZero_(b)) return [0];
  var out = [];
  var i;
  var j;
  for (i = 0; i < a.length + b.length; i++) out.push(0);
  for (i = 0; i < a.length; i++) {
    var carry = 0;
    for (j = 0; j < b.length; j++) {
      var v = out[i + j] + a[i] * b[j] + carry;
      out[i + j] = v % RSA_LIMB_BASE_;
      carry = Math.floor(v / RSA_LIMB_BASE_);
    }
    var k = i + b.length;
    while (carry) {
      if (k >= out.length) out.push(0);
      var summed = out[k] + carry;
      out[k] = summed % RSA_LIMB_BASE_;
      carry = Math.floor(summed / RSA_LIMB_BASE_);
      k++;
    }
  }
  return rsaTrim_(out);
}

function rsaShlBits_(a, bits) {
  if (!bits) return rsaTrim_(a.slice());
  var limbShift = Math.floor(bits / 24);
  var bitShift = bits % 24;
  var out = [];
  var i;
  for (i = 0; i < limbShift; i++) out.push(0);
  var carry = 0;
  var factor = 1;
  for (i = 0; i < bitShift; i++) factor *= 2;
  for (i = 0; i < a.length; i++) {
    var v = a[i] * factor + carry;
    out.push(v % RSA_LIMB_BASE_);
    carry = Math.floor(v / RSA_LIMB_BASE_);
  }
  if (carry) out.push(carry);
  return rsaTrim_(out);
}

function rsaShr1_(a) {
  var out = [];
  var carry = 0;
  var i;
  for (i = a.length - 1; i >= 0; i--) {
    var cur = carry * RSA_LIMB_BASE_ + a[i];
    out[i] = Math.floor(cur / 2);
    carry = cur % 2;
  }
  return rsaTrim_(out);
}

function rsaMod_(a, m) {
  a = rsaTrim_(a.slice());
  m = rsaTrim_(m);
  if (rsaIsZero_(m)) throw new Error("Division by zero");
  if (rsaCompare_(a, m) < 0) return a;
  var shift = rsaBitLength_(a) - rsaBitLength_(m);
  var shifted = rsaShlBits_(m, shift);
  var s;
  for (s = 0; s <= shift; s++) {
    if (rsaCompare_(a, shifted) >= 0) a = rsaSub_(a, shifted);
    if (rsaIsZero_(a)) return [0];
    if (s !== shift) shifted = rsaShr1_(shifted);
  }
  return rsaTrim_(a);
}

function rsaModPow_(base, exponentBytes, modulus) {
  var result = [1];
  var b = rsaMod_(base, modulus);
  var started = false;
  var i;
  var bit;
  for (i = 0; i < exponentBytes.length; i++) {
    var byte = exponentBytes[i] & 255;
    for (bit = 7; bit >= 0; bit--) {
      if (!started) {
        if (((byte >> bit) & 1) === 0) continue;
        started = true;
        result = b.slice();
        continue;
      }
      result = rsaMod_(rsaMul_(result, result), modulus);
      if (((byte >> bit) & 1) === 1) result = rsaMod_(rsaMul_(result, b), modulus);
    }
  }
  return started ? result : [1];
}

function rsaModulusLength_(nBytes) {
  var i = 0;
  while (i < nBytes.length - 1 && (nBytes[i] & 255) === 0) i++;
  return nBytes.length - i;
}

function verifyPkcs1Sha256_(signatureBytes, nB64, eB64, digestBytes) {
  var nBytes = base64UrlToBytes_(nB64);
  var eBytes = base64UrlToBytes_(eB64);
  if (!nBytes.length || !eBytes.length || !signatureBytes || !signatureBytes.length) return false;
  var n = bytesToRsa_(nBytes);
  var exponent = bytesToRsa_(eBytes);
  var sig = bytesToRsa_(signatureBytes);
  if (rsaIsZero_(n) || rsaIsZero_(exponent) || rsaCompare_(sig, n) >= 0) return false;
  var k = rsaModulusLength_(nBytes);
  if (!k || signatureBytes.length > k) return false;
  var em = rsaToFixedBytes_(rsaModPow_(sig, eBytes, n), k);
  return pkcs1Sha256Matches_(em, digestBytes);
}

function pkcs1Sha256Matches_(em, digestBytes) {
  var prefix = [
    0x30, 0x31, 0x30, 0x0d, 0x06, 0x09, 0x60, 0x86, 0x48, 0x01,
    0x65, 0x03, 0x04, 0x02, 0x01, 0x05, 0x00, 0x04, 0x20
  ];
  if (!em || !digestBytes) return false;
  if (em.length < prefix.length + digestBytes.length + 11) return false;
  if (em[0] !== 0x00 || em[1] !== 0x01) return false;
  var offset = 2;
  var padding = 0;
  while (offset < em.length && em[offset] === 0xff) {
    padding++;
    offset++;
  }
  if (padding < 8 || offset >= em.length || em[offset] !== 0x00) return false;
  offset++;
  if (em.length - offset !== prefix.length + digestBytes.length) return false;
  var i;
  for (i = 0; i < prefix.length; i++) {
    if (em[offset + i] !== prefix[i]) return false;
  }
  for (i = 0; i < digestBytes.length; i++) {
    if (em[offset + prefix.length + i] !== (digestBytes[i] & 255)) return false;
  }
  return true;
}

// END google-apps-script-full-merged.gs — if this line is missing in Apps Script Code.gs, the paste was truncated.
