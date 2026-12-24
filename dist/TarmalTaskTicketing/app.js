const SHEET_WEB_APP_URL = Auth.SHEET_WEB_APP_URL;

const LOCAL_KEY = "tarmal-ticket-drafts";
const LOCAL_BACKUP_KEY = "tarmal-ticket-drafts-backup";
const DELETED_TICKETS_KEY = "tarmal-deleted-tickets";
const USERS_KEY = "tarmal-users";
const TICKETS_BROADCAST_CHANNEL = "tarmal-ticket-drafts-bc";
const form = document.querySelector("#ticketForm");
const ticketFormOwnerPanel = document.querySelector("#ticketFormOwnerPanel");
const ticketFormOwnerTrigger = document.querySelector("#ticketFormOwnerTrigger");
const ticketEditOwnerPanel = document.querySelector("#ticketEditOwnerPanel");
const ticketEditOwnerTrigger = document.querySelector("#ticketEditOwnerTrigger");
const ticketCreateJuniorNote = document.querySelector("#ticketCreateJuniorNote");
const ticketEditJuniorNote = document.querySelector("#ticketEditJuniorNote");
const ticketFormSubmitButton = document.querySelector("#ticketFormSubmitButton");
const ticketFormSubmitLabel = document.querySelector("#ticketFormSubmitLabel");
const ticketSubmitProgress = document.querySelector("#ticketSubmitProgress");
const ticketSubmitProgressLabel = document.querySelector("#ticketSubmitProgressLabel");
const ticketSubmitProgressPercent = document.querySelector("#ticketSubmitProgressPercent");
const ticketSubmitProgressFill = document.querySelector("#ticketSubmitProgressFill");
const DEFAULT_TICKET_OWNERS = ["Suraj", "Sushil", "Dishon"];
const DEFAULT_TICKET_SORT = "milestone-open-desc";
const CLEARED_TICKET_SORT = "recent";
/** Soft TTL for legacy pending without field list. Explicit pendingFields do not expire by TTL. */
const PENDING_SYNC_TTL_MS = 180000;
/** Keep Milestone/date pending edits until the sheet GET matches — do not TTL-drop them. */
const PENDING_FIELD_SYNC_MAX_MS = 30 * 60 * 1000;
const UNSYNCED_LOCAL_RETENTION_MS = 600000;
const SOFT_DELETED_STATUS = "Deleted";
const BUSY_RETRY_ATTEMPTS = 8;
const BUSY_RETRY_DELAY_MS = 1500;
/** Initial DOM rows for ticket/project tables — keeps first paint fast with 700+ tickets. */
const TABLE_PAGE_SIZE = 80;
const TABLE_PAGE_STEP = 80;
const EXCLUDED_TICKET_OWNERS = new Set(["Bhanu", "Noorali"]);
const HIERARCHY_KEY = "tarmal-user-hierarchy";
/** v3: parents stay expanded by default; completed children hide until show-completed. */
const SUBTASK_COLLAPSE_KEY = "tarmal-subtask-collapsed-v3";
const SUBTASK_COLLAPSE_KEY_LEGACY = "tarmal-subtask-collapsed";
const SUBTASK_COLLAPSE_KEY_V2 = "tarmal-subtask-collapsed-v2";
let lastTicketSearchQueryForExpand = null;
let lastProjectSearchQueryForExpand = null;
/** Parents where the user chose to show completed children this session (survives re-renders). */
const sessionExpandedCompletedParents = { tickets: new Set(), projects: new Set() };
const FALLBACK_HIERARCHY = [
  { user: "Suraj", manager: "", email: "sap@tarmalsteel.com" },
  { user: "Sushil", manager: "Suraj", email: "sushilpatil3760@gmail.com" },
  { user: "Dishon", manager: "Sushil", email: "dishonigogo07@gmail.com" }
];
const rows = document.querySelector("#ticketRows");
const syncText = document.querySelector("#syncText");
const statusDot = document.querySelector("#statusDot");
const syncCard = document.querySelector("#syncCard");
const topbarExpandStatus = document.querySelector("#topbarExpandStatus");
const topbarExpandStatusDot = document.querySelector("#topbarExpandStatusDot");
const topbarExpandSyncText = document.querySelector("#topbarExpandSyncText");
const tabButtons = document.querySelectorAll(".tab-button");
const tabPanels = document.querySelectorAll(".tab-panel");
const totalCount = document.querySelector("#totalCount");
const progressCount = document.querySelector("#progressCount");
const pendingCount = document.querySelector("#pendingCount");
const priorityCount = document.querySelector("#priorityCount");
const completedCount = document.querySelector("#completedCount");
const openCount = document.querySelector("#openCount");
const blockedCount = document.querySelector("#blockedCount");
const completionRate = document.querySelector("#completionRate");
const dashboardSubtitle = document.querySelector("#dashboardSubtitle");
const dashboardWelcomeTitle = document.querySelector("#dashboardWelcomeTitle");
const dashboardCompletionRing = document.querySelector("#dashboardCompletionRing");
const statusPanelTotal = document.querySelector("#statusPanelTotal");
const ownerPanelTotal = document.querySelector("#ownerPanelTotal");
const dashboardRecentList = document.querySelector("#dashboardRecentList");
const dashboardOnTrack = document.querySelector("#dashboardOnTrack");
const dashboardOnTrackMsg = document.querySelector("#dashboardOnTrackMsg");
const totalDelta = document.querySelector("#totalDelta");
const progressDelta = document.querySelector("#progressDelta");
const pendingDelta = document.querySelector("#pendingDelta");
const completedDelta = document.querySelector("#completedDelta");
const totalSparkline = document.querySelector("#totalSparkline");
const progressSparkline = document.querySelector("#progressSparkline");
const pendingSparkline = document.querySelector("#pendingSparkline");
const completedSparkline = document.querySelector("#completedSparkline");
const DASHBOARD_SUBTITLE = "Here’s what’s happening with your IT & operations today.";
const performanceSubtitle = document.querySelector("#performanceSubtitle");
const performanceOwnerFilter = document.querySelector("#performanceOwnerFilter");
const performanceTypeFilter = document.querySelector("#performanceTypeFilter");
const exportPerformanceButton = document.querySelector("#exportPerformanceButton");
const perfAssignedCount = document.querySelector("#perfAssignedCount");
const perfCompletedCount = document.querySelector("#perfCompletedCount");
const perfProgressCount = document.querySelector("#perfProgressCount");
const perfPendingCount = document.querySelector("#perfPendingCount");
const perfCompletionRate = document.querySelector("#perfCompletionRate");
const perfBlockedCount = document.querySelector("#perfBlockedCount");
const perfOverdueCount = document.querySelector("#perfOverdueCount");
const perfHighPriorityCount = document.querySelector("#perfHighPriorityCount");
const perfAvgCloseDays = document.querySelector("#perfAvgCloseDays");
const performanceTeamPanel = document.querySelector("#performanceTeamPanel");
const performanceTeamTotal = document.querySelector("#performanceTeamTotal");
const performanceTeamRows = document.querySelector("#performanceTeamRows");
const performanceDetailLayout = document.querySelector("#performanceDetailLayout");
const perfStatusTitle = document.querySelector("#perfStatusTitle");
const perfStatusTotal = document.querySelector("#perfStatusTotal");
const perfStatusList = document.querySelector("#perfStatusList");
const perfTypeTotal = document.querySelector("#perfTypeTotal");
const perfTypeList = document.querySelector("#perfTypeList");
const perfPriorityTotal = document.querySelector("#perfPriorityTotal");
const perfPriorityList = document.querySelector("#perfPriorityList");
const perfTeamChart = document.querySelector("#perfTeamChart");
const perfRecentTitle = document.querySelector("#perfRecentTitle");
const perfRecentList = document.querySelector("#perfRecentList");
const performancePeriodFilters = document.querySelector("#performancePeriodFilters");
const performancePeriodTitle = document.querySelector("#performancePeriodTitle");
const performancePeriodTotal = document.querySelector("#performancePeriodTotal");
const performancePeriodHead = document.querySelector("#performancePeriodHead");
const performancePeriodRows = document.querySelector("#performancePeriodRows");
const sideTotalCount = document.querySelector("#sideTotalCount");
const sideOpenCount = document.querySelector("#sideOpenCount");
const sideBlockedCount = document.querySelector("#sideBlockedCount");
const statusList = document.querySelector("#statusList");
const ownerList = document.querySelector("#ownerList");
const latestTicketList = document.querySelector("#latestTicketList");
const refreshSheetButton = document.querySelector("#refreshSheetButton");
const exportButton = document.querySelector("#exportButton");
const clearLocalButton = document.querySelector("#clearLocalButton");
const ticketSearchFilter = document.querySelector("#ticketSearchFilter");
const ticketStatusFilterPanel = document.querySelector("#ticketStatusFilterPanel");
const ticketStatusFilterTrigger = document.querySelector("#ticketStatusFilterTrigger");
const ticketOwnerFilterPanel = document.querySelector("#ticketOwnerFilterPanel");
const ticketOwnerFilterTrigger = document.querySelector("#ticketOwnerFilterTrigger");
const ticketTypeFilterPanel = document.querySelector("#ticketTypeFilterPanel");
const ticketTypeFilterTrigger = document.querySelector("#ticketTypeFilterTrigger");
const ticketCompanyFilterPanel = document.querySelector("#ticketCompanyFilterPanel");
const ticketCompanyFilterTrigger = document.querySelector("#ticketCompanyFilterTrigger");
const ticketPriorityFilterPanel = document.querySelector("#ticketPriorityFilterPanel");
const ticketPriorityFilterTrigger = document.querySelector("#ticketPriorityFilterTrigger");
const ticketBhanuFilterPanel = document.querySelector("#ticketBhanuFilterPanel");
const ticketBhanuFilterTrigger = document.querySelector("#ticketBhanuFilterTrigger");
const ticketRaisedByFilterPanel = document.querySelector("#ticketRaisedByFilterPanel");
const ticketRaisedByFilterTrigger = document.querySelector("#ticketRaisedByFilterTrigger");
const ticketSortFilter = document.querySelector("#ticketSortFilter");
const ticketCompletedAtHeader = document.querySelector("#ticketCompletedAtHeader");
const clearTicketFilters = document.querySelector("#clearTicketFilters");
const ticketFilterSummary = document.querySelector("#ticketFilterSummary");
const projectSearchFilter = document.querySelector("#projectSearchFilter");
const projectStatusFilterPanel = document.querySelector("#projectStatusFilterPanel");
const projectStatusFilterTrigger = document.querySelector("#projectStatusFilterTrigger");
const projectOwnerFilterPanel = document.querySelector("#projectOwnerFilterPanel");
const projectOwnerFilterTrigger = document.querySelector("#projectOwnerFilterTrigger");
const projectRaisedByFilterPanel = document.querySelector("#projectRaisedByFilterPanel");
const projectRaisedByFilterTrigger = document.querySelector("#projectRaisedByFilterTrigger");
const projectTypeFilterPanel = document.querySelector("#projectTypeFilterPanel");
const projectTypeFilterTrigger = document.querySelector("#projectTypeFilterTrigger");
const projectCompanyFilterPanel = document.querySelector("#projectCompanyFilterPanel");
const projectCompanyFilterTrigger = document.querySelector("#projectCompanyFilterTrigger");
const projectPriorityFilterPanel = document.querySelector("#projectPriorityFilterPanel");
const projectPriorityFilterTrigger = document.querySelector("#projectPriorityFilterTrigger");
const projectSortFilter = document.querySelector("#projectSortFilter");
const clearProjectFilters = document.querySelector("#clearProjectFilters");
const projectFilterSummary = document.querySelector("#projectFilterSummary");
const projectTable = document.querySelector("#projectTable");
const projectRows = document.querySelector("#projectRows");
const projectActionsHeader = document.querySelector("#projectActionsHeader");
const refreshProjectsSheetButton = document.querySelector("#refreshProjectsSheetButton");
const exportProjectsButton = document.querySelector("#exportProjectsButton");
const openProjectTicketCreateButton = document.querySelector("#openProjectTicketCreateButton");
const presentationDeck = document.querySelector("#presentationDeck");
const presentationSummary = document.querySelector("#presentationSummary");
const enterPresentModeButton = document.querySelector("#enterPresentModeButton");
const exitPresentModeButton = document.querySelector("#exitPresentModeButton");
const presentationHero = document.querySelector("#presentationHero");
const presentationBoard = document.querySelector(".presentation-board");
const togglePresentationHeroButton = document.querySelector("#togglePresentationHeroButton");
const presentationTypeFilterPanel = document.querySelector("#presentationTypeFilterPanel");
const presentationTypeFilterTrigger = document.querySelector("#presentationTypeFilterTrigger");
const presentationOwnerFilter = document.querySelector("#presentationOwnerFilter");
const presentationPriorityFilter = document.querySelector("#presentationPriorityFilter");
const presentationSearchFilter = document.querySelector("#presentationSearchFilter");
const presentationPeriodFilters = document.querySelector("#presentationPeriodFilters");
const presentationCustomRange = document.querySelector("#presentationCustomRange");
const presentationDateFrom = document.querySelector("#presentationDateFrom");
const presentationDateTo = document.querySelector("#presentationDateTo");
const kanbanColumns = document.querySelector("#kanbanColumns");
const kanbanSearchFilter = document.querySelector("#kanbanSearchFilter");
const kanbanOwnerFilter = document.querySelector("#kanbanOwnerFilter");
const kanbanPriorityFilter = document.querySelector("#kanbanPriorityFilter");
const kanbanShowCompleted = document.querySelector("#kanbanShowCompleted");
const kanbanFilterSummary = document.querySelector("#kanbanFilterSummary");
const toggleSidebarButton = document.querySelector("#toggleSidebarButton");
const expandSidebarButton = document.querySelector("#expandSidebarButton");
const expandSidebarButtonCompact = document.querySelector("#expandSidebarButtonCompact");
const collapseTopbarButton = document.querySelector("#collapseTopbarButton");
const expandTopbarButton = document.querySelector("#expandTopbarButton");
const topbarExpandBar = document.querySelector("#topbarExpandBar");
const togglePerformanceFiltersButton = document.querySelector("#togglePerformanceFiltersButton");
const expandPerformanceFiltersButton = document.querySelector("#expandPerformanceFiltersButton");
const activeTabLabel = document.querySelector("#activeTabLabel");
const topbarPageTitle = document.querySelector("#topbarPageTitle");
const topbarExpandPageTitle = document.querySelector("#topbarExpandPageTitle");
const ticketTable = document.querySelector("#ticketTable");
const ticketActionsHeader = document.querySelector("#ticketActionsHeader");
const ticketEditModal = document.querySelector("#ticketEditModal");
const ticketCreateModal = document.querySelector("#ticketCreateModal");
const openTicketCreateButton = document.querySelector("#openTicketCreateButton");
const closeTicketCreateButton = document.querySelector("#closeTicketCreateButton");
const cancelTicketCreateButton = document.querySelector("#cancelTicketCreateButton");
const ticketEditForm = document.querySelector("#ticketEditForm");
const ticketEditSheetRow = document.querySelector("#ticketEditSheetRow");
const closeTicketEditButton = document.querySelector("#closeTicketEditButton");
const cancelTicketEditButton = document.querySelector("#cancelTicketEditButton");
const deleteTicketEditButton = document.querySelector("#deleteTicketEditButton");
const ticketDeleteConfirmModal = document.querySelector("#ticketDeleteConfirmModal");
const ticketDeleteConfirmText = document.querySelector("#ticketDeleteConfirmText");
const ticketDeleteConfirmTitle = document.querySelector("#ticketDeleteConfirmTitle");
const confirmDeleteTicketButton = document.querySelector("#confirmDeleteTicketButton");
const cancelDeleteTicketButton = document.querySelector("#cancelDeleteTicketButton");
const closeTicketDeleteConfirmButton = document.querySelector("#closeTicketDeleteConfirmButton");
const ticketDeleteError = document.querySelector("#ticketDeleteError");
const ticketEditSaveButton = document.querySelector("#ticketEditSaveButton");
const ticketFormParentSheetRow = document.querySelector("#ticketFormParentSheetRow");
const ticketFormFocusField = document.querySelector("#ticketFormFocusField");
const ticketFormFocusToggle = document.querySelector("#ticketFormFocusToggle");
const ticketEditFocusField = document.querySelector("#ticketEditFocusField");
const ticketEditFocusToggle = document.querySelector("#ticketEditFocusToggle");
const ticketCreateParentContext = document.querySelector("#ticketCreateParentContext");
const ticketCreateParentLabel = document.querySelector("#ticketCreateParentLabel");
const clearTicketCreateParentButton = document.querySelector("#clearTicketCreateParentButton");
const ticketEditParentSheetRow = document.querySelector("#ticketEditParentSheetRow");
const ticketEditParentContext = document.querySelector("#ticketEditParentContext");
const ticketEditApprovalNote = document.querySelector("#ticketEditApprovalNote");
const ticketEditParentLink = document.querySelector("#ticketEditParentLink");
const addSubtaskFromEditButton = document.querySelector("#addSubtaskFromEditButton");
const printMomEditButton = document.querySelector("#printMomEditButton");
const emailMomEditButton = document.querySelector("#emailMomEditButton");
const momPrintOptionsModal = document.querySelector("#momPrintOptionsModal");
const momPrintIncludeProjectWork = document.querySelector("#momPrintIncludeProjectWork");
const confirmMomPrintOptionsButton = document.querySelector("#confirmMomPrintOptionsButton");
const cancelMomPrintOptionsButton = document.querySelector("#cancelMomPrintOptionsButton");
const closeMomPrintOptionsButton = document.querySelector("#closeMomPrintOptionsButton");
const ticketNotesEditor = document.querySelector("#ticketNotesEditor");
const ticketNotesInput = document.querySelector("#ticketNotesInput");
const ticketEditNotesEditor = document.querySelector("#ticketEditNotesEditor");
const ticketEditNotesInput = document.querySelector("#ticketEditNotesInput");
const screenshotPreviewModal = document.querySelector("#screenshotPreviewModal");
const screenshotPreviewImage = document.querySelector("#screenshotPreviewImage");
const screenshotPreviewFrame = document.querySelector("#screenshotPreviewFrame");
const screenshotPreviewTitle = document.querySelector("#screenshotPreviewTitle");
const screenshotPreviewCounter = document.querySelector("#screenshotPreviewCounter");
const screenshotPreviewFallback = document.querySelector("#screenshotPreviewFallback");
const screenshotPreviewOpenLink = document.querySelector("#screenshotPreviewOpenLink");
const screenshotPreviewExternal = document.querySelector("#screenshotPreviewExternal");
const screenshotPreviewDownload = document.querySelector("#screenshotPreviewDownload");
const screenshotPreviewEyebrow = document.querySelector("#screenshotPreviewEyebrow");
const screenshotPreviewPrev = document.querySelector("#screenshotPreviewPrev");
const screenshotPreviewNext = document.querySelector("#screenshotPreviewNext");
const closeScreenshotPreviewButton = document.querySelector("#closeScreenshotPreviewButton");
const screenshotPreviewNotice = document.querySelector("#screenshotPreviewNotice");

let screenshotPreviewState = { urls: [], index: 0, title: "", eyebrow: "Attachment" };
let activeEditTicket = null;
/** Edit-form fields the user changed this session — block populate/rebind from wiping them. */
let ticketEditDirtyFields = new Set();
/** Snapshot of dates when the editor opened — restored on Cancel if Today was stamped locally. */
let activeEditOriginalDates = null;
/** Sticky for this edit session — keeps checkbox checked across Status change syncs. */
let activeEditForceOutsideHours = false;
/** Sheet rows currently shown in the outside-hours ticket list (for edit-checkbox prefill). */
let lastOutsideHoursSheetRows = new Set();

const TAB_LABELS = {
  dashboard: "Dashboard",
  performance: "Performance",
  tickets: "Tickets",
  projects: "Projects",
  presentation: "Presentation",
  procurement: "Procurement",
  kanban: "Kanban",
  "asset-register": "Register Asset",
  "asset-list": "IT Assets",
  consumables: "Consumables",
  documents: "DMS",
  users: "Users"
};

const IT_OWNER_NAMES = ["Suraj", "Sushil", "Dishon"];

const CHROME_COLLAPSED_KEY = "tarmal-chrome-collapsed";
const SIDEBAR_COLLAPSED_KEY = "tarmal-sidebar-collapsed";
const TOPBAR_COLLAPSED_KEY = "tarmal-topbar-collapsed";
const PERFORMANCE_FILTERS_COLLAPSED_KEY = "tarmal-performance-filters-collapsed";
const TOOLBAR_COLLAPSED_PREFIX = "tarmal-toolbar-";
const PRESENTATION_HERO_COLLAPSED_KEY = "tarmal-presentation-hero-collapsed";
/** Presentation Type default: SAP + Infra only — MOM is opt-in, never part of first-load All. */
const PRESENTATION_TYPE_FILTER_KEY = "tarmal-presentation-type-filter-v2";
const DEFAULT_PRESENTATION_TYPES = ["SAP", "Infra"];
let selectedPresentationTypes = DEFAULT_PRESENTATION_TYPES.slice();
let selectedPresentationOwner = "all";
let selectedPresentationPriority = "all";
let selectedPresentationPeriod = "all";
let presentModeFullscreenSync = false;
const DEFAULT_COLLAPSED_TOOLBARS = new Set(["tickets", "projects", "procurement", "kanban", "assets", "consumables", "users"]);

const KANBAN_COLUMNS = [
  { id: "pending", label: "Not Started", statusClass: "status-pending" },
  { id: "progress", label: "In Progress", statusClass: "status-progress" },
  { id: "blocked", label: "Blocked", statusClass: "status-blocked" },
  { id: "approval", label: "Pending Approval", statusClass: "status-approval" },
  { id: "completed", label: "Completed", statusClass: "status-completed" },
  { id: "other", label: "Other", statusClass: "status-other" }
];

/* Presentation board: Completed → In progress → Not started (user order).
   Blocked / Pending Approval sit after In progress when present. */
const PRESENTATION_KANBAN_COLUMNS = [
  { id: "completed", label: "Completed", statusClass: "status-completed", alwaysShow: true },
  { id: "progress", label: "In progress", statusClass: "status-progress", alwaysShow: true },
  { id: "blocked", label: "Blocked", statusClass: "status-blocked", alwaysShow: false },
  { id: "approval", label: "Pending Approval", statusClass: "status-approval", alwaysShow: false },
  { id: "pending", label: "Not started", statusClass: "status-pending", alwaysShow: true },
  { id: "other", label: "Other", statusClass: "status-other", alwaysShow: false }
];

function isTicketOriginalOwnerBhanu(ticket) {
  const text = cleanText(ticket?.["Bhanu List"]);
  return /^bhanu/i.test(text);
}

function getTicketOriginalOwnerValue(ticket) {
  return isTicketOriginalOwnerBhanu(ticket) ? "Bhanu" : "";
}

function getTicketRaisedByValue(ticket) {
  return cleanText(ticket?.["Raised By"]);
}

function uniqueCaseInsensitive(values) {
  const byKey = new Map();
  values.forEach((value) => {
    const text = cleanText(value);
    if (!text) return;
    const key = text.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, text);
  });
  return [...byKey.values()];
}

const ticketMultiFilters = [
  { panel: ticketStatusFilterPanel, trigger: ticketStatusFilterTrigger, defaultLabel: "All", getValues: (ticket) => ticket.Status },
  { panel: ticketOwnerFilterPanel, trigger: ticketOwnerFilterTrigger, defaultLabel: "All", getValues: (ticket) => getTicketAssignees(ticket) },
  { panel: ticketTypeFilterPanel, trigger: ticketTypeFilterTrigger, defaultLabel: "All", getValues: (ticket) => ticket.Type, extraOptions: ["Project"] },
  { panel: ticketCompanyFilterPanel, trigger: ticketCompanyFilterTrigger, defaultLabel: "All", getValues: (ticket) => getTicketCompany(ticket), staticOptions: ["TWP", "FIL", "FAL", "BDL", "TMM"] },
  { panel: ticketPriorityFilterPanel, trigger: ticketPriorityFilterTrigger, defaultLabel: "All", getValues: (ticket) => ticket.Priority, labelFormatter: formatPriorityLabel },
  { panel: ticketBhanuFilterPanel, trigger: ticketBhanuFilterTrigger, defaultLabel: "All", getValues: (ticket) => getTicketOriginalOwnerValue(ticket), staticOptions: ["Bhanu"] },
  { panel: ticketRaisedByFilterPanel, trigger: ticketRaisedByFilterTrigger, defaultLabel: "All", getValues: getTicketRaisedByValue, caseInsensitive: true }
];

const projectMultiFilters = [
  { panel: projectStatusFilterPanel, trigger: projectStatusFilterTrigger, defaultLabel: "All", getValues: (ticket) => ticket.Status },
  { panel: projectOwnerFilterPanel, trigger: projectOwnerFilterTrigger, defaultLabel: "All", getValues: (ticket) => getTicketAssignees(ticket) },
  { panel: projectRaisedByFilterPanel, trigger: projectRaisedByFilterTrigger, defaultLabel: "All", getValues: (ticket) => ticket["Raised By"] },
  { panel: projectTypeFilterPanel, trigger: projectTypeFilterTrigger, defaultLabel: "All", getValues: (ticket) => ticket.Type, staticOptions: ["SAP", "Infra", "MOM"] },
  { panel: projectCompanyFilterPanel, trigger: projectCompanyFilterTrigger, defaultLabel: "All", getValues: (ticket) => getTicketCompany(ticket), staticOptions: ["TWP", "FIL", "FAL", "BDL", "TMM"] },
  { panel: projectPriorityFilterPanel, trigger: projectPriorityFilterTrigger, defaultLabel: "All", getValues: (ticket) => ticket.Priority, labelFormatter: formatPriorityLabel }
];

const presentationMultiFilters = [
  {
    panel: presentationTypeFilterPanel,
    trigger: presentationTypeFilterTrigger,
    defaultLabel: "SAP & Infra",
    staticOptions: ["SAP", "Infra", "MOM"],
    onChange: () => {
      syncPresentationTypeSelectionFromDom({ persist: true, snapEmptyToDefault: true });
      schedulePresentationViewRender();
    }
  }
];

const allMultiFilters = () => [...ticketMultiFilters, ...projectMultiFilters, ...presentationMultiFilters]
  .filter((filter) => filter.panel && filter.trigger);
const userForm = document.querySelector("#userForm");
const userFormManager = document.querySelector("#userFormManager");
const userCreateModal = document.querySelector("#userCreateModal");
const openUserCreateButton = document.querySelector("#openUserCreateButton");
const closeUserCreateButton = document.querySelector("#closeUserCreateButton");
const cancelUserCreateButton = document.querySelector("#cancelUserCreateButton");
const rolePreset = document.querySelector("#rolePreset");
const rightsCheckboxes = document.querySelector("#rightsCheckboxes");
const userTableHead = document.querySelector("#userTableHead");
const userRows = document.querySelector("#userRows");
const orgHierarchyTree = document.querySelector("#orgHierarchyTree");
const deleteSelectedUsersButton = document.querySelector("#deleteSelectedUsersButton");
const refreshUsersButton = document.querySelector("#refreshUsersButton");
const userPasswordInput = document.querySelector("#userPassword");
const generatePasswordButton = document.querySelector("#generatePasswordButton");
const copyPasswordButton = document.querySelector("#copyPasswordButton");
const logoutButton = document.querySelector("#logoutButton");
const raisedBySuggestions = document.querySelector("#raisedBySuggestions");

const USER_RIGHTS = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Dashboard", description: "View ticket metrics and summaries" },
  { id: "createTicket", label: "Create Tickets", shortLabel: "Create", description: "Submit new tickets" },
  { id: "editTicket", label: "Edit Tickets", shortLabel: "Edit", description: "Update existing tickets" },
  { id: "exportData", label: "Export Data", shortLabel: "Export", description: "Download ticket CSV exports" },
  { id: "syncSheet", label: "Sync Data", shortLabel: "Sync", description: "Refresh and push ticket data" },
  { id: "manageUsers", label: "Manage Users", shortLabel: "Users", description: "Create users and change rights" },
  { id: "viewAssets", label: "View IT Assets", shortLabel: "View Assets", description: "View the IT assets list and register" },
  { id: "manageAssets", label: "Manage IT Assets", shortLabel: "Mgr Assets", description: "Register, edit, delete, and export IT assets" },
  { id: "viewConsumables", label: "View Consumables", shortLabel: "View Cons.", description: "View the Consumables inventory tab" },
  { id: "manageConsumables", label: "Manage Consumables", shortLabel: "Mgr Cons.", description: "Create/edit items and record stock movements" },
  { id: "editConsumableHistory", label: "Edit Consumable History", shortLabel: "Edit Cons. Hist.", description: "Edit or delete stock movement history rows" },
  { id: "viewDocuments", label: "View Documents", shortLabel: "View Docs", description: "Browse and preview IT documents shared with you" },
  { id: "manageDocuments", label: "Manage Documents", shortLabel: "Mgr Docs", description: "Upload documents and control user access" },
  { id: "deleteDocuments", label: "Delete Documents", shortLabel: "Del Docs", description: "Allow deleting documents in DMS" }
];

const ROLE_PRESETS = {
  admin: ["dashboard", "createTicket", "editTicket", "exportData", "syncSheet", "manageUsers", "viewAssets", "manageAssets", "viewConsumables", "manageConsumables", "editConsumableHistory", "viewDocuments", "manageDocuments", "deleteDocuments"],
  agent: ["dashboard", "createTicket", "exportData", "syncSheet", "viewAssets", "viewConsumables", "viewDocuments"],
  viewer: ["dashboard"]
};

const sampleUsers = [
  {
    id: "user-admin",
    name: "Admin",
    username: "admin",
    email: "admin@tarmal.com",
    password: "1234",
    active: true,
    rights: { dashboard: true, createTicket: true, editTicket: true, exportData: true, syncSheet: true, manageUsers: true, viewAssets: true, manageAssets: true, viewConsumables: true, manageConsumables: true, editConsumableHistory: true, viewDocuments: true, manageDocuments: true, deleteDocuments: true }
  },
  {
    id: "user-bhanu",
    name: "Bhanu",
    username: "Bhanu",
    email: "bhanu@tarmal.com",
    password: "Tarmal@Bhanu123",
    active: true,
    rights: { dashboard: true, createTicket: true, editTicket: true, exportData: true, syncSheet: true, manageUsers: true, viewAssets: true, manageAssets: true, viewConsumables: true, manageConsumables: true, editConsumableHistory: true, viewDocuments: true, manageDocuments: true, deleteDocuments: true }
  },
  {
    id: "user-suraj",
    name: "Suraj",
    username: "Suraj",
    email: "suraj@tarmal.com",
    password: "Tarmal@Suraj123",
    active: true,
    rights: { dashboard: true, createTicket: true, editTicket: true, exportData: true, syncSheet: false, manageUsers: false, viewAssets: true, manageAssets: true, viewConsumables: true, manageConsumables: true, editConsumableHistory: true, viewDocuments: true, manageDocuments: true, deleteDocuments: true }
  },
  {
    id: "user-sushil",
    name: "Sushil",
    username: "Sushil",
    email: "sushil@tarmal.com",
    password: "Tarmal@Sushil123",
    active: true,
    rights: { dashboard: true, createTicket: true, editTicket: false, exportData: false, syncSheet: true, manageUsers: false, viewAssets: true, manageAssets: false, viewConsumables: false, manageConsumables: false, editConsumableHistory: false, viewDocuments: true, manageDocuments: false, deleteDocuments: false }
  },
  {
    id: "user-dishon",
    name: "Dishon",
    username: "Dishon",
    email: "",
    password: "Tarmal@Dishon123",
    active: true,
    rights: { dashboard: true, createTicket: false, editTicket: false, exportData: false, syncSheet: false, manageUsers: false, viewAssets: false, manageAssets: false, viewConsumables: false, manageConsumables: false, editConsumableHistory: false, viewDocuments: false, manageDocuments: false, deleteDocuments: false }
  }
];

function createUserId() {
  return `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emptyRights() {
  return Object.fromEntries(USER_RIGHTS.map((right) => [right.id, false]));
}

function normalizeRights(rights = {}) {
  const normalized = emptyRights();
  USER_RIGHTS.forEach((right) => {
    normalized[right.id] = Boolean(rights[right.id]);
  });
  return normalized;
}

function ensureUserPasswords(users) {
  return Auth.ensureAdminUser(users).map((user) => {
    if (user.id === Auth.ADMIN_USER.id || String(user.username || "").toLowerCase() === "admin") {
      return Auth.normalizeUser(user);
    }

    return Auth.normalizeUser({
      ...user,
      password: user.password || `Tarmal@${user.name}123`,
      username: user.username || user.name,
      active: user.active !== false
    });
  });
}

function readUsers() {
  return ensureUserPasswords(Auth.readUsers());
}

async function writeUsers(users) {
  const normalized = ensureUserPasswords(users.map((user) => ({
    ...user,
    rights: normalizeRights(user.rights)
  })));
  Auth.saveUsers(normalized);
  try {
    await Auth.syncUsersToSheet(normalized);
  } catch (error) {
    console.error("User sync failed", error);
    throw error;
  }
  return normalized;
}

async function refreshUsersFromSheet() {
  if (!SHEET_WEB_APP_URL) return readUsers();

  try {
    await Auth.loadUsersFromSheet({ deferSync: true });
    Auth.refreshSessionRights();
    renderUsers();
    return readUsers();
  } catch (error) {
    console.error(error);
    return readUsers();
  }
}

function renderRightsForm(selectedRights = emptyRights()) {
  rightsCheckboxes.innerHTML = USER_RIGHTS.map((right) => `
    <label class="right-option">
      <input type="checkbox" name="right-${right.id}" value="${right.id}" ${selectedRights[right.id] ? "checked" : ""}>
      <span>
        <strong>${escapeHtml(right.label)}</strong>
        <small>${escapeHtml(right.description)}</small>
      </span>
    </label>
  `).join("");
}

function rightsFromForm(formElement) {
  const rights = emptyRights();
  USER_RIGHTS.forEach((right) => {
    rights[right.id] = Boolean(formElement.querySelector(`[name="right-${right.id}"]`)?.checked);
  });
  return rights;
}

function applyRolePreset(preset) {
  const rights = preset === "custom"
    ? emptyRights()
    : Object.fromEntries(
        USER_RIGHTS.map((right) => [right.id, ROLE_PRESETS[preset]?.includes(right.id) || false])
      );
  renderRightsForm(rights);
}

function renderUserTableHead() {
  userTableHead.innerHTML = `
    <th class="checkbox-col" scope="col">
      <input type="checkbox" id="selectAllUsers" aria-label="Select all users">
    </th>
    <th scope="col">Name</th>
    <th scope="col">Login</th>
    <th scope="col">Manager</th>
    <th class="password-head-col" scope="col">Password</th>
    ${USER_RIGHTS.map((right) => `
      <th class="right-col" scope="col" title="${escapeHtml(right.description || right.label)}">
        ${escapeHtml(right.shortLabel || right.label)}
      </th>
    `).join("")}
    <th class="actions-col" scope="col">Actions</th>
  `;
}

function updateDeleteSelectedState() {
  const selectedCount = userRows.querySelectorAll(".user-select:checked").length;
  deleteSelectedUsersButton.disabled = selectedCount === 0;
  deleteSelectedUsersButton.textContent = selectedCount
    ? `Delete Selected (${selectedCount})`
    : "Delete Selected";
}

function renderUsers() {
  const users = readUsers().map((user) => ({
    ...user,
    rights: normalizeRights(user.rights)
  }));
  renderUserTableHead();
  populateUserFormManagerSelect();
  renderOrgHierarchy();

  const selectAllUsers = document.querySelector("#selectAllUsers");
  selectAllUsers?.addEventListener("change", () => {
    userRows.querySelectorAll(".user-select").forEach((checkbox) => {
      checkbox.checked = selectAllUsers.checked;
    });
    updateDeleteSelectedState();
  });

  if (!users.length) {
    userRows.innerHTML = `<tr class="empty-row"><td colspan="${USER_RIGHTS.length + 7}">No users yet.</td></tr>`;
    updateDeleteSelectedState();
    return;
  }

  const canEditManagers = canEditOrgHierarchy();
  userRows.innerHTML = users
    .map((user) => {
      const managerName = managerNameForPortalUser(user);
      const managerCell = canEditManagers
        ? managerSelectHtml(managerName, hierarchyUserNameForPortalUser(user))
        : escapeHtml(managerName || "—");
      return `
      <tr data-user-id="${escapeHtml(user.id)}">
        <td class="checkbox-col">
          <input class="user-select" type="checkbox" aria-label="Select ${escapeHtml(user.name)}">
        </td>
        <td class="name-col">${escapeHtml(user.name)}</td>
        <td class="email-col">${escapeHtml(user.username || user.email || user.name)}</td>
        <td class="manager-col">${managerCell}</td>
        <td class="password-col">
          <div class="password-col-inner">
            <code class="password-chip">${escapeHtml(user.password || "")}</code>
            <button class="text-button regenerate-password-button" type="button" data-user-id="${escapeHtml(user.id)}">New</button>
          </div>
        </td>
        ${USER_RIGHTS.map((right) => `
          <td class="right-col">
            <input
              type="checkbox"
              class="user-right"
              data-right="${right.id}"
              aria-label="${escapeHtml(user.name)} ${escapeHtml(right.label)}"
              ${user.rights[right.id] ? "checked" : ""}
            >
          </td>
        `).join("")}
        <td class="actions-col">
          <button class="text-button delete-user-button" type="button" data-user-id="${escapeHtml(user.id)}">Delete</button>
        </td>
      </tr>
    `;
    })
    .join("");

  userRows.querySelectorAll(".user-select").forEach((checkbox) => {
    checkbox.addEventListener("change", updateDeleteSelectedState);
  });

  userRows.querySelectorAll(".user-manager-select").forEach((select) => {
    select.addEventListener("change", async () => {
      const row = select.closest("tr");
      const userId = row?.dataset.userId;
      const user = readUsers().find((entry) => entry.id === userId);
      if (!user) return;
      const previous = managerNameForPortalUser(user);
      select.disabled = true;
      try {
        await savePortalUserManager(user, select.value);
        renderUsers();
        renderTickets({ force: true });
      } catch (error) {
        select.value = previous;
        alert(error?.message || "Could not save manager. Redeploy Apps Script if UserMaster writes were recently added.");
        console.error(error);
      } finally {
        select.disabled = false;
      }
    });
  });

  userRows.querySelectorAll(".user-right").forEach((checkbox) => {
    checkbox.addEventListener("change", async () => {
      const row = checkbox.closest("tr");
      const userId = row.dataset.userId;
      const rightId = checkbox.dataset.right;
      const allUsers = readUsers();
      const user = allUsers.find((entry) => entry.id === userId);
      if (!user) return;

      const previousChecked = Boolean(user.rights[rightId]);
      user.rights = normalizeRights({
        ...user.rights,
        [rightId]: checkbox.checked
      });

      checkbox.disabled = true;
      try {
        await writeUsers(allUsers);
        Auth.refreshSessionRights();
        row.classList.add("rights-row-saved");
        setTimeout(() => row.classList.remove("rights-row-saved"), 1200);
      } catch (error) {
        checkbox.checked = previousChecked;
        user.rights[rightId] = previousChecked;
        Auth.saveUsers(allUsers);
        alert("Could not save user rights. Redeploy Apps Script if IT Assets rights were recently added.");
        console.error(error);
      } finally {
        checkbox.disabled = false;
      }
    });
  });

  userRows.querySelectorAll(".regenerate-password-button").forEach((button) => {
    button.addEventListener("click", async () => {
      const userId = button.dataset.userId;
      const allUsers = readUsers();
      const user = allUsers.find((entry) => entry.id === userId);
      if (!user) return;

      const nextPassword = Auth.generatePassword();
      user.password = nextPassword;
      await writeUsers(allUsers);
      renderUsers();
      alert(`New password for ${user.name}: ${nextPassword}`);
    });
  });

  userRows.querySelectorAll(".delete-user-button").forEach((button) => {
    button.addEventListener("click", async () => {
      const userId = button.dataset.userId;
      const allUsers = readUsers();
      const user = allUsers.find((entry) => entry.id === userId);
      if (!user) return;
      if (Auth.isBuiltInAdmin(user)) {
        alert("The built-in admin user cannot be deleted.");
        return;
      }
      if (!confirm(`Delete user "${user.name}"?`)) return;
      Auth.markDeletedUsers(user);
      await writeUsers(allUsers.filter((entry) => entry.id !== userId));
      renderUsers();
    });
  });

  updateDeleteSelectedState();
}

const sampleTickets = [
  {
    Task: "Quotation for HRMS Cloud server storage capacity addition",
    Priority: "80",
    Owner: "Suraj",
    "Raised By": "Abdulkadir",
    Status: "Not started",
    Type: "Daily - Infra",
    "Start date": "2026-06-12",
    "End date": "",
    Milestone: "",
    Notes: "",
    "Bhanu List": ""
  },
  {
    Task: "Receive and deploy replacement printers for Kokotoni as a replacement",
    Priority: "20",
    Owner: "Sushil",
    "Raised By": "Sushil",
    Status: "In progress",
    Type: "Daily - Infra",
    "Start date": "2026-06-11",
    "End date": "",
    Milestone: "",
    Notes: "Verify functionality, record asset details, and arrange installation.",
    "Bhanu List": ""
  }
];

let ticketsMemoryCache = null;
let ticketEditSubmitInFlight = false;
let ticketEditDeleteInFlight = false;
let ticketsBroadcastChannel = null;

function createTicketId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function createSubmissionId() {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function emptyTicketsFallback() {
  // Never inject demo samples when a live sheet URL is configured.
  return SHEET_WEB_APP_URL ? [] : sampleTickets.map((ticket) => ({ ...ticket }));
}

function parseTicketsJson(raw) {
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : null;
}

function readTickets() {
  if (ticketsMemoryCache) return ticketsMemoryCache;

  const saved = localStorage.getItem(LOCAL_KEY);
  if (!saved) {
    ticketsMemoryCache = emptyTicketsFallback();
    return ticketsMemoryCache;
  }

  try {
    const parsed = parseTicketsJson(saved);
    if (!parsed) {
      throw new Error("Ticket drafts were not an array.");
    }
    ticketsMemoryCache = parsed;
    return ticketsMemoryCache;
  } catch (primaryError) {
    console.warn("Corrupt ticket drafts; trying backup.", primaryError);
    try {
      const backup = localStorage.getItem(LOCAL_BACKUP_KEY);
      if (backup) {
        const parsedBackup = parseTicketsJson(backup);
        if (parsedBackup) {
          ticketsMemoryCache = parsedBackup;
          return ticketsMemoryCache;
        }
      }
    } catch (backupError) {
      console.warn("Ticket drafts backup unreadable.", backupError);
    }
    ticketsMemoryCache = emptyTicketsFallback();
    return ticketsMemoryCache;
  }
}

let ticketsWriteEpoch = 0;

/** Plain-text notes kept in the local draft cache. HTML and images stay in memory and on the sheet. */
const DRAFT_NOTES_MAX_CHARS = 2000;
/** If the slim list still exceeds the browser quota, keep this many newest drafts and retry once. */
const DRAFT_CACHE_KEEP = 200;
/** Skip the backup copy when the slim payload is already large — the backup used to double quota use. */
const DRAFT_BACKUP_MAX_CHARS = 1500000;

function isStorageQuotaError(error) {
  if (!error) return false;
  const name = String(error.name || "");
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") return true;
  const code = Number(error.code);
  if (code === 22 || code === 1014) return true;
  return /quota/i.test(String(error.message || error));
}

function capDraftNotes(value) {
  let text = cleanNotesText(value);
  text = text.replace(/data:[^;,\s]+;base64,[a-z0-9+/=\s]+/gi, "");
  if (text.length > DRAFT_NOTES_MAX_CHARS) text = text.slice(0, DRAFT_NOTES_MAX_CHARS);
  return text.trim();
}

function slimScreenshotUrlsForDraft(urls) {
  if (!Array.isArray(urls)) return [];
  const kept = [];
  for (const url of urls) {
    const text = String(url || "").trim();
    if (!text || text.length > 500 || /^data:/i.test(text)) continue;
    kept.push(text);
    if (kept.length >= 12) break;
  }
  return kept;
}

/**
 * Local cache is only for restoring the editor and the ticket list after reload.
 * NotesHtml, base64 screenshots, and attachment binaries are omitted — those live
 * in memory for this tab and on the sheet after sync.
 */
function slimTicketForDraftStorage(ticket) {
  if (!ticket || typeof ticket !== "object") return ticket;
  const notes = capDraftNotes(ticket.Notes || ticket.Remarks || "");
  const slim = {
    Task: cleanText(ticket.Task),
    Priority: ticket.Priority || "",
    Owner: cleanText(ticket.Owner),
    Assignees: formatAssignees(ticket.Assignees || ticket.assignees || ticket.Owner),
    "Raised By": cleanText(ticket["Raised By"]),
    Status: cleanText(ticket.Status),
    Type: cleanText(ticket.Type),
    Company: normalizeTicketCompanyCode(ticket.Company),
    "Start date": ticket["Start date"] || "",
    "End date": ticket["End date"] || "",
    Milestone: ticket.Milestone || "",
    parentSheetRow: Number(ticket.parentSheetRow) || 0,
    Notes: notes,
    Remarks: notes,
    "Bhanu List": cleanText(ticket["Bhanu List"]),
    "Outside Hours": normalizeOutsideHoursFlag(ticket["Outside Hours"]),
    ticketId: cleanText(ticket.ticketId || ticket.TicketId || ""),
    Recurrence: resolveTicketRecurrenceValue(ticket),
    RecurrenceNext: ticket.RecurrenceNext || ticket["Recurrence Next"] || "",
    RecurrenceParentId: cleanText(ticket.RecurrenceParentId || ticket["Recurrence Parent Id"] || ""),
    submissionId: cleanText(ticket.submissionId || ""),
    sheetRow: Number(ticket.sheetRow) || 0,
    pendingSheetSync: Number(ticket.pendingSheetSync) || 0,
    pendingFields: Array.isArray(ticket.pendingFields) ? ticket.pendingFields.slice(0, 24) : [],
    createdOn: ticket.createdOn || "",
    lastUpdated: ticket.lastUpdated || "",
    closedOn: ticket.closedOn || "",
    closedOnRaw: ticket.closedOnRaw || ticket.closedOn || ""
  };
  const screenshots = slimScreenshotUrlsForDraft(ticket.ScreenshotUrls);
  if (screenshots.length) slim.ScreenshotUrls = screenshots;
  return slim;
}

function ticketDraftRecency(ticket, index) {
  const updated = Date.parse(ticket?.lastUpdated || ticket?.createdOn || "") || 0;
  const pending = Number(ticket?.pendingSheetSync) || 0;
  return Math.max(updated, pending, index);
}

function pruneTicketDrafts(tickets, keep) {
  const list = Array.isArray(tickets) ? tickets : [];
  if (list.length <= keep) return list;
  const ranked = list.map((ticket, index) => ({
    index,
    score: ticketDraftRecency(ticket, index)
  }));
  ranked.sort((a, b) => b.score - a.score);
  const keepIndexes = new Set(ranked.slice(0, keep).map((entry) => entry.index));
  return list.filter((_, index) => keepIndexes.has(index));
}

function persistTicketDraftCache(tickets) {
  const slim = (Array.isArray(tickets) ? tickets : []).map(slimTicketForDraftStorage);
  const dropBackup = () => {
    try {
      localStorage.removeItem(LOCAL_BACKUP_KEY);
    } catch {
      /* ignore */
    }
  };
  const writeBackup = (json) => {
    if (!json || json.length > DRAFT_BACKUP_MAX_CHARS) {
      dropBackup();
      return;
    }
    try {
      localStorage.setItem(LOCAL_BACKUP_KEY, json);
    } catch (error) {
      console.warn("Could not write ticket drafts backup.", error);
      dropBackup();
    }
  };

  let json = JSON.stringify(slim);
  try {
    localStorage.setItem(LOCAL_KEY, json);
    writeBackup(json);
    return { ok: true, pruned: false };
  } catch (error) {
    if (!isStorageQuotaError(error)) {
      console.warn("Could not write ticket drafts.", error);
      return { ok: false, pruned: false };
    }
    console.warn("Ticket draft storage quota exceeded; pruning old drafts.", error);
    dropBackup();
    const pruned = pruneTicketDrafts(slim, DRAFT_CACHE_KEEP);
    json = JSON.stringify(pruned);
    try {
      localStorage.setItem(LOCAL_KEY, json);
      return { ok: true, pruned: pruned.length < slim.length };
    } catch (retryError) {
      console.warn("Ticket drafts still exceed storage quota after pruning.", retryError);
      return { ok: false, pruned: true };
    }
  }
}

function writeTickets(tickets, options = {}) {
  // Memory keeps the full ticket, including notes HTML, so sheet sync is unchanged.
  ticketsMemoryCache = tickets;
  let persistResult = { ok: false, pruned: false };
  try {
    persistResult = persistTicketDraftCache(tickets);
  } catch (error) {
    console.warn("Could not persist ticket drafts.", error);
  }
  if (!persistResult.ok && !options.skipStorageNotice) {
    setStatus("warning", "Browser storage is full. Sheet save still continues.");
  }
  const epoch = ++ticketsWriteEpoch;
  if (!options.skipBroadcast) {
    try {
      ticketsBroadcastChannel?.postMessage({ type: "tickets-updated", at: Date.now(), epoch });
    } catch {
      /* ignore */
    }
  }
}

function invalidateTicketsMemoryCache() {
  ticketsMemoryCache = null;
}

function initTicketsCrossTabSync() {
  window.addEventListener("storage", (event) => {
    if (event.key !== LOCAL_KEY && event.key !== LOCAL_BACKUP_KEY) return;
    invalidateTicketsMemoryCache();
    scheduleRenderTickets({ immediate: true });
  });

  if (typeof BroadcastChannel === "function") {
    try {
      ticketsBroadcastChannel = new BroadcastChannel(TICKETS_BROADCAST_CHANNEL);
      ticketsBroadcastChannel.addEventListener("message", (event) => {
        if (event?.data?.type !== "tickets-updated") return;
        // Ignore our own write — invalidating here races in-flight saves and can
        // re-render from a stale merge that landed in localStorage microseconds later.
        if (Number(event?.data?.epoch) === ticketsWriteEpoch) return;
        invalidateTicketsMemoryCache();
        scheduleRenderTickets({ immediate: true });
      });
    } catch (error) {
      console.warn("BroadcastChannel unavailable for ticket sync.", error);
    }
  }
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

const TICKET_COMPANIES = ["TWP", "FIL", "FAL", "BDL", "TMM"];
const DEFAULT_TICKET_COMPANY = "TWP";
let ticketCreateCompanyTouched = false;
let ticketEditCompanyTouched = false;

function normalizeTicketCompanyCode(value) {
  const code = cleanText(value).toUpperCase();
  return TICKET_COMPANIES.includes(code) ? code : "";
}

function ticketTextHasWord(text, word) {
  const escaped = String(word || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return false;
  return new RegExp(`(^|[^A-Za-z0-9])${escaped}([^A-Za-z0-9]|$)`, "i").test(String(text || ""));
}

function ticketCompanyWholeText(ticket) {
  return [
    ticket?.Task,
    ticket?.Notes,
    ticket?.Remarks,
    ticket?.NotesRaw,
    ticket?.["Raised By"],
    ticket?.Type,
    ticket?.Owner
  ].map((part) => String(part || "")).join(" ");
}

function firstTicketCompanyCode(text) {
  const source = String(text || "");
  let best = "";
  let bestIndex = Infinity;
  TICKET_COMPANIES.forEach((code) => {
    // Match FIL, BDL, and names such as TMMDB. Do not match FIL inside File.
    const match = source.match(new RegExp(`(^|[^A-Za-z0-9])(${code})(?:DB)?([^A-Za-z0-9]|$)`, "i"));
    if (!match) return;
    const index = match.index + match[1].length;
    if (index < bestIndex) {
      bestIndex = index;
      best = code;
    }
  });
  return best;
}

/** Existing tickets use company words in the task, then notes. Tarmal anywhere means TWP. */
function inferTicketCompany(ticket) {
  const whole = ticketCompanyWholeText(ticket);
  if (/tarmal/i.test(whole)) return DEFAULT_TICKET_COMPANY;
  return firstTicketCompanyCode(ticket?.Task) || firstTicketCompanyCode(whole) || DEFAULT_TICKET_COMPANY;
}

function getTicketCompany(ticket) {
  const stored = normalizeTicketCompanyCode(ticket?.Company);
  if (stored) return stored;
  const parentRow = Number(ticket?.parentSheetRow) || 0;
  if (parentRow) {
    const parent = findTicketBySheetRow(parentRow);
    if (parent) {
      return normalizeTicketCompanyCode(parent.Company) || inferTicketCompany(parent);
    }
  }
  return inferTicketCompany(ticket);
}

function ticketMatchesSelectedCompanies(ticket, companyValues) {
  if (!companyValues?.length) return true;
  return companyValues.includes(getTicketCompany(ticket));
}

function ticketCompanyDraftFromForm(formElement, notesEditor) {
  const notes = notesEditor && typeof htmlFragmentToNotesText === "function"
    ? htmlFragmentToNotesText(notesEditor)
    : (formElement?.elements?.Notes?.value || "");
  return {
    Task: formElement?.elements?.Task?.value || "",
    Notes: notes,
    Remarks: notes,
    "Raised By": formElement?.elements?.["Raised By"]?.value || "",
    Type: formElement?.elements?.Type?.value || "",
    Owner: formElement?.elements?.Owner?.value || ""
  };
}

function syncTicketCompanyFromForm(formKind) {
  const isEdit = formKind === "edit";
  const formElement = isEdit ? ticketEditForm : form;
  const parent = syncTicketCompanyLockFromParent(formElement);
  if (parent) return;
  if (isEdit ? ticketEditCompanyTouched : ticketCreateCompanyTouched) return;
  const notesEditor = isEdit ? ticketEditNotesEditor : ticketNotesEditor;
  const select = formElement?.elements?.Company;
  if (!select) return;
  select.value = inferTicketCompany(ticketCompanyDraftFromForm(formElement, notesEditor));
}

function markTicketCompanyManual(formKind) {
  const formElement = formKind === "edit" ? ticketEditForm : form;
  if (formElement?.elements?.Company?.disabled) return;
  if (formKind === "edit") {
    ticketEditCompanyTouched = true;
    markTicketEditFieldDirty("Company");
    return;
  }
  ticketCreateCompanyTouched = true;
}

function setTicketCompanyField(formElement, ticket, { manual = false } = {}) {
  const select = formElement?.elements?.Company;
  if (!select) return;
  const parent = isSubtaskTicket(ticket) ? getParentTicket(ticket) : null;
  select.value = getTicketCompany(parent || ticket || {});
  if (formElement === ticketEditForm) ticketEditCompanyTouched = manual || Boolean(parent);
  else ticketCreateCompanyTouched = manual || Boolean(parent);
  setTicketCompanyLocked(formElement, Boolean(parent));
}

function ticketCompanyLockNote(formElement) {
  if (formElement === ticketEditForm) return document.querySelector("#ticketEditCompanyLockNote");
  if (formElement === form) return document.querySelector("#ticketCreateCompanyLockNote");
  return null;
}

function setTicketCompanyLocked(formElement, locked) {
  const select = formElement?.elements?.Company;
  if (!select) return;
  const isLocked = Boolean(locked);
  select.disabled = isLocked;
  select.classList.toggle("is-company-locked", isLocked);
  select.title = isLocked ? "Same company as the parent task" : "Subsidiary company";
  const note = ticketCompanyLockNote(formElement);
  if (note) note.hidden = !isLocked;
}

function companyFromParentSheetRow(parentSheetRow) {
  const parent = findTicketBySheetRow(parentSheetRow);
  return parent ? getTicketCompany(parent) : "";
}

function applyParentCompanyToForm(formElement, parent, { lock = true } = {}) {
  if (!formElement) return "";
  if (!parent) {
    setTicketCompanyLocked(formElement, false);
    return "";
  }
  const company = getTicketCompany(parent);
  const select = formElement.elements?.Company;
  if (select && company) select.value = company;
  if (formElement === ticketEditForm) ticketEditCompanyTouched = true;
  else ticketCreateCompanyTouched = true;
  setTicketCompanyLocked(formElement, lock);
  return company;
}

function syncTicketCompanyLockFromParent(formElement) {
  const parentRow = Number(formElement?.elements?.parentSheetRow?.value) || 0;
  const parent = parentRow ? findTicketBySheetRow(parentRow) : null;
  if (parent) {
    applyParentCompanyToForm(formElement, parent, { lock: true });
    return parent;
  }
  setTicketCompanyLocked(formElement, false);
  return null;
}

function cascadeParentCompanyToChildrenLocally(parentTicket) {
  const parentRow = Number(parentTicket?.sheetRow) || 0;
  if (!parentRow || isSubtaskTicket(parentTicket)) return [];
  const company = getTicketCompany(parentTicket);
  if (!company) return [];
  const changed = [];
  const next = readTickets().map((entry) => {
    const ticket = normalizeTicket(entry);
    if (Number(ticket.parentSheetRow) !== parentRow) return entry;
    if (normalizeTicketCompanyCode(ticket.Company) === company) return entry;
    const updated = normalizeTicket({
      ...ticket,
      Company: company,
      pendingSheetSync: Date.now(),
      pendingFields: normalizePendingFieldsList([...(ticket.pendingFields || []), "Company"])
    });
    changed.push(updated);
    return updated;
  });
  if (changed.length) writeTickets(next);
  return changed;
}

function queueChildCompanyCascadeSync(changedChildren) {
  if (!SHEET_WEB_APP_URL || !Array.isArray(changedChildren) || !changedChildren.length) return;
  changedChildren.forEach((child) => {
    if (Number(child.sheetRow) < 2) return;
    sendTicketUpdateToSheet({
      ...child,
      Company: getTicketCompany(child),
      pendingFields: ["Company"]
    }).catch((error) => console.error(error));
  });
}

function healChildCompaniesFromParents({ sync = false } = {}) {
  const parents = getValidTickets().filter((ticket) => !isSubtaskTicket(ticket) && Number(ticket.sheetRow) > 0);
  const changed = [];
  parents.forEach((parent) => {
    changed.push(...cascadeParentCompanyToChildrenLocally(parent));
  });
  if (sync) queueChildCompanyCascadeSync(changed);
  return changed;
}

function cleanNotesText(value) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Preserve note/remarks line breaks for display (View popover, MOM Print/Email).
 * Also split clubbed numbered items ("… approaches. 2. BDL" → two lines).
 */
function normalizeNotesDisplayLineBreaks(text) {
  let next = cleanNotesText(text || "");
  if (!next) return "";
  next = next.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  next = next.replace(/([^\n])[ \t]+(?=\d{1,2}\.\s+)/g, "$1\n");
  return cleanNotesText(next);
}

const NOTES_STRIKE_TAGS = new Set(["s", "del", "strike"]);
const NOTES_BLOCK_TAGS = new Set(["div", "p", "li"]);
/** Durable strike markers for sheet Notes/Remarks (NotesHtml is not stored server-side). */
const NOTES_STRIKE_MARKDOWN_RE = /~~([^~\n]+)~~/g;

function notesTextHasStrikeMarkdown(text) {
  return /~~[^~\n]+~~/.test(String(text || ""));
}

/** Plain notes ↔ display: escape HTML, keep ~~strike~~ as <s>, newlines as <br>. */
function notesStrikeMarkdownToHtml(text) {
  const plain = normalizeNotesDisplayLineBreaks(text || "");
  if (!plain) return "";
  NOTES_STRIKE_MARKDOWN_RE.lastIndex = 0;
  return escapeHtml(plain)
    .replace(/\n/g, "<br>")
    .replace(NOTES_STRIKE_MARKDOWN_RE, "<s>$1</s>");
}

/** Rich editor HTML → sheet text with ~~strike~~ (survives refresh; GS drops NotesHtml). */
function notesRichHtmlToStrikeMarkdown(html) {
  const source = collapseNotesRichHtml(String(html || "").trim());
  if (!source) return "";
  const doc = new DOMParser().parseFromString(`<div>${source}</div>`, "text/html");
  const walk = (node) => {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) {
      return String(node.nodeValue || "").replace(/\u00a0/g, " ");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = String(node.tagName || "").toLowerCase();
    if (tag === "br") return "\n";
    if (tag === "img" || tag === "script" || tag === "style") return "";
    const inner = [...node.childNodes].map(walk).join("");
    if (NOTES_STRIKE_TAGS.has(tag) || nodeHasStrikeDecoration(node)) {
      const struck = String(inner || "").replace(/\n+/g, " ").trim();
      return struck ? `~~${struck}~~` : "";
    }
    if (NOTES_BLOCK_TAGS.has(tag) || tag === "tr" || /^h[1-6]$/.test(tag)) {
      return inner.replace(/\n+$/, "") + "\n";
    }
    return inner;
  };
  return cleanNotesText(walk(doc.body.firstChild));
}

function collapseNotesRichHtml(html) {
  return String(html || "")
    // Preserve line breaks: turn raw newlines into <br>, then collapse doubles.
    // (Deleting \n merged "qty"+"4."; converting \n→<br> beside existing <br> without
    // collapsing caused the huge gaps around struck rows under pre-wrap.)
    .replace(/\r\n|\r|\n/g, "<br>")
    // Strike is inline text-decoration only — drop leading/trailing <br> inside <s>,
    // not breaks between separate remark lines.
    .replace(/<s(\s[^>]*)?>\s*(?:<br\s*\/?>\s*)*/gi, "<s$1>")
    .replace(/(?:<br\s*\/?>\s*)*\s*<\/s>/gi, "</s>")
    .replace(/(<br\s*\/?>\s*){2,}/gi, "<br>")
    .replace(/^(\s|<br\s*\/?>)+|(\s|<br\s*\/?>)+$/gi, "");
}

function htmlFragmentToNotesText(root) {
  if (!root) return "";
  const walk = (node) => {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) {
      return String(node.nodeValue || "").replace(/\u00a0/g, " ");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = String(node.tagName || "").toLowerCase();
    if (tag === "br") return "\n";
    if (tag === "img" || tag === "script" || tag === "style") return "";
    const inner = [...node.childNodes].map(walk).join("");
    if (tag === "p" || tag === "div" || tag === "li" || tag === "tr" || /^h[1-6]$/.test(tag)) {
      return inner.replace(/\n+$/, "") + "\n";
    }
    return inner;
  };
  return cleanNotesText(walk(root));
}

function nodeHasStrikeDecoration(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
  const tag = String(node.tagName || "").toLowerCase();
  if (NOTES_STRIKE_TAGS.has(tag)) return true;
  if (tag !== "span") return false;
  const inlineStyle = String(node.getAttribute("style") || "").toLowerCase();
  if (/text-decoration(?:-line)?\s*:\s*[^;]*line-through/.test(inlineStyle)) return true;
  try {
    return window.getComputedStyle(node).textDecorationLine.includes("line-through");
  } catch {
    return false;
  }
}

function serializeNotesInlineNode(node) {
  if (!node) return "";
  if (node.nodeType === Node.TEXT_NODE) {
    // Keep every line break — convert \n to <br> (never delete, or "qty"+"4." merge).
    return escapeHtml(String(node.nodeValue || "").replace(/\u00a0/g, " "))
      .replace(/\r\n|\r|\n/g, "<br>");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const tag = String(node.tagName || "").toLowerCase();
  if (tag === "br") return "<br>";
  if (nodeHasStrikeDecoration(node)) {
    return `<s>${[...node.childNodes].map(serializeNotesInlineNode).join("")}</s>`;
  }
  if (tag === "img" || tag === "script" || tag === "style") return "";
  return [...node.childNodes].map(serializeNotesInlineNode).join("");
}

function notesBlockInnerHtml(node) {
  const parts = [];
  [...node.childNodes].forEach((child) => {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const tag = String(child.tagName || "").toLowerCase();
      if (tag === "br") {
        parts.push("<br>");
        return;
      }
      if (NOTES_BLOCK_TAGS.has(tag)) {
        const inner = notesBlockInnerHtml(child);
        if (inner) parts.push(inner);
        return;
      }
    }
    const piece = serializeNotesInlineNode(child);
    if (piece) parts.push(piece);
  });
  return collapseNotesRichHtml(parts.join(""));
}

function htmlFragmentToNotesRichHtml(root) {
  if (!root) return "";
  const blocks = [];
  [...root.childNodes].forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = String(node.tagName || "").toLowerCase();
      if (NOTES_BLOCK_TAGS.has(tag)) {
        const inner = notesBlockInnerHtml(node);
        if (inner) blocks.push(inner);
        return;
      }
      if (tag === "br") return;
    }
    const piece = serializeNotesInlineNode(node);
    if (piece) blocks.push(piece);
  });
  return collapseNotesRichHtml(blocks.join("<br>"));
}

function readNotesEditorRichHtml(editor) {
  if (!editor) return "";
  const clone = editor.cloneNode(true);
  clone.querySelectorAll("img").forEach((image) => image.remove());
  return htmlFragmentToNotesRichHtml(clone);
}

function normalizeEditorStrikeTags(editor) {
  if (!editor) return;
  editor.querySelectorAll("strike, del").forEach((element) => {
    const replacement = document.createElement("s");
    replacement.innerHTML = element.innerHTML;
    element.replaceWith(replacement);
  });
  editor.querySelectorAll("span[style]").forEach((element) => {
    if (!nodeHasStrikeDecoration(element)) return;
    const replacement = document.createElement("s");
    replacement.innerHTML = element.innerHTML;
    element.replaceWith(replacement);
  });
}

function getNotesEditorCaretOffset(editor) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || !editor.contains(selection.anchorNode)) {
    return null;
  }
  const range = selection.getRangeAt(0);
  const preRange = range.cloneRange();
  preRange.selectNodeContents(editor);
  preRange.setEnd(range.startContainer, range.startOffset);
  return preRange.toString().length;
}

function setNotesEditorCaretOffset(editor, offset) {
  if (offset == null || !editor) return;
  const selection = window.getSelection();
  if (!selection) return;
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, null);
  let remaining = offset;
  let node = walker.nextNode();
  while (node) {
    const len = node.nodeValue?.length || 0;
    if (remaining <= len) {
      const range = document.createRange();
      range.setStart(node, remaining);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      return;
    }
    remaining -= len;
    node = walker.nextNode();
  }
  const range = document.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function normalizeNotesEditorDom(editor) {
  if (!editor) return;
  const caretOffset = getNotesEditorCaretOffset(editor);
  normalizeEditorStrikeTags(editor);
  const normalized = htmlFragmentToNotesRichHtml(editor);
  if (editor.innerHTML !== normalized) {
    editor.innerHTML = normalized;
    if (caretOffset != null) {
      setNotesEditorCaretOffset(editor, caretOffset);
    }
  }
}

function applyNotesEditorFormat(editor, command) {
  if (!editor) return;
  editor.focus();
  if (command === "strikeThrough") {
    document.execCommand("strikeThrough", false, null);
    normalizeNotesEditorDom(editor);
  }
}

function normalizePriority(value) {
  const text = cleanText(value).toLowerCase();
  if (text === "high" || text === "80") return "80";
  if (text === "low" || text === "20") return "20";
  const num = Number(text);
  if (!Number.isNaN(num) && num >= 80) return "80";
  return "20";
}

/** Display-only priority label. Storage stays 80/20 (or existing High/Low/Medium text). */
function formatPriorityLabel(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const lower = raw.toLowerCase();
  if (lower === "80" || lower === "high") return "High";
  if (lower === "20" || lower === "low") return "Low";
  if (lower === "medium" || lower === "med" || lower === "50") return "Medium";
  const num = Number(raw);
  if (Number.isFinite(num) && /^-?\d+(\.\d+)?$/.test(raw)) {
    if (num >= 80) return "High";
    if (num <= 20) return "Low";
    return "Medium";
  }
  if (/^(high|low|medium)$/i.test(raw)) {
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  }
  return raw;
}

function countNotesImages(editor) {
  return getNotesAttachmentPanel(editor)?.querySelectorAll(".ticket-notes-attachment-item").length || 0;
}

function getNotesAttachmentPanel(editor) {
  return editor?.parentElement?.querySelector("[data-notes-attachments]") || null;
}

function parseNotesHtmlParts(html) {
  if (!html) return { text: "", attachments: [] };

  const doc = new DOMParser().parseFromString(html, "text/html");
  const attachments = [];
  doc.querySelectorAll("img").forEach((image) => {
    attachments.push({
      src: image.getAttribute("src") || "",
      driveUrl: image.getAttribute("data-drive-url") || ""
    });
    const wrapper = image.closest(".ticket-notes-attachment");
    if (wrapper) {
      wrapper.remove();
    } else {
      image.remove();
    }
  });

  const text = htmlFragmentToNotesText(doc.body);
  const textHtml = htmlFragmentToNotesRichHtml(doc.body);
  return { text, textHtml, attachments };
}

function collectAttachmentsFromPanel(panel) {
  if (!panel) return [];
  return [...panel.querySelectorAll(".ticket-notes-attachment-item")].map((row) => ({
    src: row.dataset.src || "",
    driveUrl: row.dataset.driveUrl || ""
  }));
}

function buildNotesHtmlFromParts(textOrParts, attachments) {
  let text = "";
  let textHtml = "";
  if (textOrParts && typeof textOrParts === "object" && !Array.isArray(textOrParts)) {
    text = String(textOrParts.text || "");
    textHtml = String(textOrParts.textHtml || "");
  } else {
    text = String(textOrParts || "");
  }

  const parts = [];
  const rich = collapseNotesRichHtml(textHtml || (text ? escapeHtml(text).replace(/\n/g, "<br>") : ""));
  if (rich) {
    parts.push(rich);
  }
  attachments.forEach((item) => {
    const driveUrl = item.driveUrl || "";
    const src = item.src || driveUrl;
    const driveAttr = driveUrl ? ` data-drive-url="${escapeHtml(driveUrl)}"` : "";
    parts.push(`<img src="${escapeHtml(src)}" class="ticket-notes-image"${driveAttr} alt="Screenshot">`);
  });
  return parts.join("<br>");
}

function dedupeNoteAttachments(attachments) {
  const seen = new Set();
  return attachments.filter((item) => {
    const key = extractDriveFileId(item.driveUrl || item.src) || item.src;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function removeNotesAttachmentRow(row, panel, editor, hiddenInput) {
  if (!row || !panel) return;
  row.remove();
  panel.hidden = !panel.children.length;
  panel.classList.toggle("has-attachments", panel.children.length > 0);
  syncTicketNotesHiddenInput(editor, hiddenInput);
}

function clearNotesAttachmentDropIndicators(panel) {
  panel?.querySelectorAll(".ticket-notes-attachment-item.is-drop-before, .ticket-notes-attachment-item.is-drop-after")
    .forEach((row) => row.classList.remove("is-drop-before", "is-drop-after"));
}

function initNotesAttachmentDragDrop(panel, editor, hiddenInput) {
  if (!panel || panel.dataset.attachmentDragReady === "true") return;
  panel.dataset.attachmentDragReady = "true";

  let dragRow = null;
  let dragPointerId = null;
  let dragActive = false;
  let startX = 0;
  let startY = 0;

  const cleanupDrag = () => {
    dragRow?.classList.remove("is-dragging");
    clearNotesAttachmentDropIndicators(panel);
    panel.classList.remove("is-reordering-attachments");
    dragRow = null;
    dragPointerId = null;
    dragActive = false;
  };

  const rowAtPoint = (x, y) => {
    panel.querySelectorAll(".ticket-notes-attachment-item.is-dragging").forEach((row) => {
      row.style.pointerEvents = "none";
    });
    const target = document.elementFromPoint(x, y)?.closest(".ticket-notes-attachment-item") || null;
    panel.querySelectorAll(".ticket-notes-attachment-item.is-dragging").forEach((row) => {
      row.style.pointerEvents = "";
    });
    return target;
  };

  const showDropIndicator = (target, clientX) => {
    clearNotesAttachmentDropIndicators(panel);
    if (!target || target === dragRow) return;
    const rect = target.getBoundingClientRect();
    target.classList.add(clientX < rect.left + rect.width / 2 ? "is-drop-before" : "is-drop-after");
  };

  panel.addEventListener("pointerdown", (event) => {
    const handle = event.target.closest(".ticket-notes-attachment-drag-handle");
    if (!handle || event.button !== 0) return;

    const row = handle.closest(".ticket-notes-attachment-item");
    if (!row) return;

    event.preventDefault();
    dragRow = row;
    dragPointerId = event.pointerId;
    dragActive = false;
    startX = event.clientX;
    startY = event.clientY;
    handle.setPointerCapture(event.pointerId);
  });

  panel.addEventListener("pointermove", (event) => {
    if (dragPointerId !== event.pointerId || !dragRow) return;

    if (!dragActive) {
      const moved = Math.hypot(event.clientX - startX, event.clientY - startY);
      if (moved < 6) return;
      dragActive = true;
      dragRow.classList.add("is-dragging");
      panel.classList.add("is-reordering-attachments");
    }

    event.preventDefault();
    showDropIndicator(rowAtPoint(event.clientX, event.clientY), event.clientX);
  });

  const finishDrag = (event) => {
    if (dragPointerId !== event.pointerId || !dragRow) return;

    if (dragActive) {
      const target = rowAtPoint(event.clientX, event.clientY);
      if (target && target !== dragRow) {
        const rect = target.getBoundingClientRect();
        if (event.clientX < rect.left + rect.width / 2) {
          target.before(dragRow);
        } else {
          target.after(dragRow);
        }
        syncTicketNotesHiddenInput(editor, hiddenInput);
      }
    }

    try {
      event.target.closest(".ticket-notes-attachment-drag-handle")?.releasePointerCapture?.(event.pointerId);
    } catch (_error) {
      /* ignore */
    }
    cleanupDrag();
  };

  panel.addEventListener("pointerup", finishDrag);
  panel.addEventListener("pointercancel", finishDrag);
}

function migrateInlineEditorImagesToPanel(editor, hiddenInput) {
  const panel = getNotesAttachmentPanel(editor);
  if (!panel || !editor) return;

  const inlineImages = [...editor.querySelectorAll("img")];
  if (!inlineImages.length) return;

  const attachments = collectAttachmentsFromPanel(panel);
  inlineImages.forEach((image) => {
    attachments.push({
      src: image.getAttribute("src") || "",
      driveUrl: image.getAttribute("data-drive-url") || ""
    });
    image.closest(".ticket-notes-attachment")?.remove();
    image.remove();
  });

  renderNotesAttachmentsPanel(panel, dedupeNoteAttachments(attachments), editor, hiddenInput);
}

function renderNotesAttachmentsPanel(panel, attachments, editor, hiddenInput) {
  if (!panel) return;

  initNotesAttachmentDragDrop(panel, editor, hiddenInput);
  panel.replaceChildren();
  attachments.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "ticket-notes-attachment-item";
    row.dataset.src = item.src || "";
    row.dataset.driveUrl = item.driveUrl || "";

    const dragHandle = document.createElement("button");
    dragHandle.type = "button";
    dragHandle.className = "ticket-notes-attachment-drag-handle";
    dragHandle.setAttribute("aria-label", `Drag screenshot ${index + 1} to reorder`);
    dragHandle.title = "Drag to reorder";
    dragHandle.innerHTML = "<span aria-hidden=\"true\"></span><span aria-hidden=\"true\"></span>";

    const previewTile = document.createElement("div");
    previewTile.className = "ticket-notes-attachment-preview";
    previewTile.setAttribute("role", "button");
    previewTile.tabIndex = 0;
    previewTile.setAttribute("aria-label", `Preview screenshot ${index + 1}`);

    const image = document.createElement("img");
    image.src = item.src || item.driveUrl || "";
    image.alt = `Screenshot ${index + 1}`;
    image.draggable = false;
    previewTile.appendChild(image);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "ticket-notes-attachment-remove";
    removeButton.setAttribute("aria-label", "Remove attachment");
    removeButton.title = "Remove attachment";
    removeButton.textContent = "×";
    removeButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      removeNotesAttachmentRow(row, panel, editor, hiddenInput);
    });

    const removeLink = document.createElement("button");
    removeLink.type = "button";
    removeLink.className = "ticket-notes-attachment-remove-link";
    removeLink.textContent = "Remove";
    removeLink.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      removeNotesAttachmentRow(row, panel, editor, hiddenInput);
    });

    const openPreview = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const urls = collectAttachmentsFromPanel(panel)
        .map((attachment) => attachment.driveUrl || attachment.src)
        .filter(Boolean);
      if (urls.length) openScreenshotPreview(urls, index);
    };

    previewTile.addEventListener("click", openPreview);
    previewTile.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        openPreview(event);
      }
    });

    row.append(dragHandle, previewTile, removeButton, removeLink);
    panel.appendChild(row);
  });

  panel.hidden = !attachments.length;
  panel.classList.toggle("has-attachments", attachments.length > 0);
}

function addAttachmentToNotesEditor(editor, hiddenInput, attachment) {
  const panel = getNotesAttachmentPanel(editor);
  const attachments = collectAttachmentsFromPanel(panel);
  attachments.push(attachment);
  renderNotesAttachmentsPanel(panel, attachments, editor, hiddenInput);
  syncTicketNotesHiddenInput(editor, hiddenInput);
}

function attachmentsFromTicketNotes(ticket = {}) {
  if (ticket.NotesHtml) {
    return parseNotesHtmlParts(ticket.NotesHtml).attachments;
  }

  return extractDriveLinksFromNotes(ticket).map((url) => {
    const fileId = extractDriveFileId(url);
    const src = fileId
      ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`
      : url;
    return { src, driveUrl: url };
  });
}

function notesSheetText(text) {
  return String(text || "").trim();
}

function extractDriveFileId(url) {
  const value = String(url || "");
  const filePathMatch = value.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch) return filePathMatch[1];
  const idParamMatch = value.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch && value.includes("drive.google.com")) return idParamMatch[1];
  return "";
}

function toScreenshotEmbedUrl(url) {
  const fileId = extractDriveFileId(url);
  if (fileId) return `https://drive.google.com/file/d/${fileId}/preview`;
  return "";
}

function toDriveDownloadUrl(url) {
  const fileId = extractDriveFileId(url);
  if (fileId) return `https://drive.google.com/uc?export=download&id=${fileId}`;
  return "";
}

function isDataImageUrl(url) {
  return /^data:image\//i.test(String(url || ""));
}

function isDriveScreenshotUrl(url) {
  return Boolean(extractDriveFileId(url));
}

function extractDriveLinksFromNotes(ticket) {
  const urls = [];
  const text = [ticket.Notes, ticket.Remarks].filter(Boolean).join("\n");
  const linkPattern = /Screenshot\s+\d+\s*:\s*(https?:\/\/\S+)/gi;
  let match = linkPattern.exec(text);
  while (match) {
    urls.push(match[1]);
    match = linkPattern.exec(text);
  }

  const genericDrivePattern = /(https?:\/\/drive\.google\.com\/\S+)/gi;
  let driveMatch = genericDrivePattern.exec(text);
  while (driveMatch) {
    urls.push(driveMatch[1]);
    driveMatch = genericDrivePattern.exec(text);
  }

  return dedupeScreenshotUrls(urls);
}

function dedupeScreenshotUrls(urls) {
  const seen = new Set();
  const unique = [];
  urls.forEach((url) => {
    const value = String(url || "").trim();
    if (!value) return;
    const key = extractDriveFileId(value) || value;
    if (seen.has(key)) return;
    seen.add(key);
    unique.push(value);
  });
  return unique;
}

function stripScreenshotMetadata(text) {
  const lines = String(text || "").split(/\r?\n/);
  const kept = lines
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      if (/^Screenshot\s+\d+\s*:?\s*$/i.test(line)) return false;
      if (/^Screenshot\s+\d+\s*:\s*https?:\/\//i.test(line)) return false;
      if (/^https?:\/\/drive\.google\.com\/\S+$/i.test(line)) return false;
      if (/^\[\d+ screenshots? attached\]$/i.test(line)) return false;
      if (/^\[Screenshot attached\]$/i.test(line)) return false;
      return true;
    })
    .map((line) => line
      .replace(/Screenshot\s+\d+\s*:\s*https?:\/\/\S+/gi, "")
      .replace(/https?:\/\/drive\.google\.com\/\S+/gi, "")
      .trim())
    .filter(Boolean);

  return kept.join("\n").trim();
}

function stripPresentationTag(text) {
  // Legacy cleanup: older builds stored [PRESENTATION] in Notes for starring.
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^\[PRESENTATION\]$/i.test(line))
    .join("\n")
    .replace(/\[PRESENTATION\]/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function buildNotesTextForSheet(ticket) {
  let text = stripPresentationTag(stripScreenshotMetadata(cleanNotesText(ticket.Remarks || ticket.Notes || "")));
  const links = dedupeScreenshotUrls([
    ...extractDriveLinksFromNotes(ticket),
    ...collectScreenshotUrlsFromHtml(ticket.NotesHtml)
      .filter((url) => isDriveScreenshotUrl(url))
  ]);
  if (!links.length) return text;
  const linkLines = links.map((url, index) => `Screenshot ${index + 1}: ${url}`);
  return [text, ...linkLines].filter(Boolean).join("\n");
}

function collectScreenshotUrlsFromHtml(html) {
  if (!html) return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const urls = [];
  doc.querySelectorAll("img").forEach((image) => {
    const driveUrl = cleanText(image.getAttribute("data-drive-url"));
    const src = cleanText(image.getAttribute("src"));
    if (driveUrl) {
      urls.push(driveUrl);
      return;
    }
    const fromSrc = extractDriveFileId(src)
      ? `https://drive.google.com/file/d/${extractDriveFileId(src)}/view`
      : "";
    if (fromSrc) urls.push(fromSrc);
    else if (src) urls.push(src);
  });
  return urls;
}

function collectTicketScreenshotUrls(ticket = {}) {
  const rawNotes = String(
    ticket.NotesRaw
    || [ticket.Notes, ticket.Remarks].find((value) =>
      /Screenshot\s+\d+\s*:/i.test(String(value || "")) || /drive\.google\.com/i.test(String(value || ""))
    )
    || ""
  ).trim();

  return dedupeScreenshotUrls([
    ...extractDriveLinksFromNotes({ Notes: rawNotes, Remarks: rawNotes }),
    ...extractDriveLinksFromNotes(ticket),
    ...collectScreenshotUrlsFromHtml(ticket.NotesHtml || ""),
    ...(Array.isArray(ticket.ScreenshotUrls) ? ticket.ScreenshotUrls : [])
  ]);
}

function ensureTicketNotesHtml(ticket, screenshotUrls = []) {
  const htmlUrls = collectScreenshotUrlsFromHtml(ticket.NotesHtml || "");
  if (htmlUrls.length && htmlUrls.length >= screenshotUrls.length) {
    return ticket.NotesHtml || "";
  }
  if (!screenshotUrls.length) {
    return ticket.NotesHtml || "";
  }

  const notesText = screenshotUrls
    .map((url, index) => `Screenshot ${index + 1}: ${url}`)
    .join("\n");
  return buildNotesHtmlFromDriveLinks({ Notes: notesText, Remarks: notesText });
}

function ticketAttachmentLabelCount(ticket) {
  const match = String(ticket.Remarks || ticket.Notes || "").match(/\[(\d+)\s+screenshots?\s+attached\]/i);
  return match ? Number(match[1]) : 0;
}

function buildNotesHtmlFromDriveLinks(ticket) {
  const urls = extractDriveLinksFromNotes(ticket);
  if (!urls.length) return "";

  return urls.map((url) => {
    const fileId = extractDriveFileId(url);
    const thumb = fileId
      ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`
      : toScreenshotPreviewUrl(url);
    return `<img src="${thumb}" class="ticket-notes-image" data-drive-url="${url}" alt="Screenshot">`;
  }).join("<br>");
}

function normalizeDateKey(value) {
  const text = String(value || "").trim();
  if (!text) return "";

  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    return text.slice(0, 10);
  }

  const parsed = parseTicketDate(text);
  if (!parsed) return text.toLowerCase();

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function ticketDatesMatch(left, right) {
  const a = normalizeDateKey(left);
  const b = normalizeDateKey(right);
  if (!a && !b) return true;
  return a === b;
}

function canonicalizeTicketDate(value) {
  const sanitized = sanitizeDateField(value);
  if (!sanitized) return "";
  const key = normalizeDateKey(sanitized);
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : sanitized;
}

function ticketIdentityKey(ticket) {
  return `${cleanText(ticket.Task)}||${cleanText(ticket.Owner)}`;
}

function ticketStableId(ticket) {
  return cleanText(ticket?.ticketId || ticket?.TicketId || "");
}

function ticketsMatchIdentity(left, right) {
  if (!left || !right) return false;
  const leftId = ticketStableId(left);
  const rightId = ticketStableId(right);
  if (leftId && rightId) return leftId === rightId;
  return ticketIdentityKey(left) === ticketIdentityKey(right);
}

function normalizeNotesForCompare(ticket) {
  const raw = String(ticket?.Notes || ticket?.Remarks || "");
  return cleanText(stripPresentationTag(stripScreenshotMetadata(raw)));
}

function readDeletedTicketTombstones() {
  try {
    const saved = localStorage.getItem(DELETED_TICKETS_KEY);
    const parsed = JSON.parse(saved || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDeletedTicketTombstones(entries) {
  try {
    localStorage.setItem(
      DELETED_TICKETS_KEY,
      JSON.stringify(
        entries
          .filter((entry) => entry && (entry.key || entry.ticketId))
          .slice(-200)
      )
    );
  } catch (error) {
    console.warn("Could not store deleted-ticket markers.", error);
  }
}

// After a local delete, briefly hide the row if a slow sheet soft-delete still
// returns it. Do NOT keep hiding live (non-Deleted) sheet rows for a full day —
// that made restored / failed-delete tickets vanish from the app while visible
// on the sheet (e.g. Completed SAP projects missing from Presentation).
const DELETED_TOMBSTONE_MAX_MS = 86400000;
const DELETED_TOMBSTONE_LIVE_RACE_MS = 120000;

function markDeletedTicketTombstone({ sheetRow, task, owner, ticketId = "" }) {
  const entries = readDeletedTicketTombstones();
  entries.push({
    // Keep sheetRow only for diagnostics — never match tombstones by row alone
    // (deleteRow / soft-delete successors can occupy the same number).
    sheetRow: Number(sheetRow) || 0,
    ticketId: cleanText(ticketId),
    key: ticketIdentityKey({ Task: task, Owner: owner }),
    at: Date.now()
  });
  writeDeletedTicketTombstones(entries);
}

function findRemoteTicketForTombstone(entry, remoteById, remoteByKey) {
  if (entry?.ticketId && remoteById.has(entry.ticketId)) return remoteById.get(entry.ticketId);
  if (entry?.key && remoteByKey.has(entry.key)) return remoteByKey.get(entry.key);
  return null;
}

function isDeletedTicketTombstone(ticket) {
  const key = ticketIdentityKey(ticket);
  const ticketId = ticketStableId(ticket);
  const now = Date.now();
  const status = cleanText(ticket?.Status);
  const isLiveRemote = Boolean(status) && status !== SOFT_DELETED_STATUS;
  return readDeletedTicketTombstones().some((entry) => {
    const age = now - (entry.at || 0);
    if (age > DELETED_TOMBSTONE_MAX_MS) return false;
    const idMatch = Boolean(ticketId && entry.ticketId && entry.ticketId === ticketId);
    const keyMatch = Boolean(key && entry.key === key);
    if (!idMatch && !keyMatch) return false;
    // Sheet still has a live row: only honor a fresh tombstone (delete race).
    if (isLiveRemote && age > DELETED_TOMBSTONE_LIVE_RACE_MS) return false;
    return true;
  });
}

function reconcileDeletedTicketTombstones(remoteTickets) {
  const remoteById = new Map();
  const remoteByKey = new Map();
  remoteTickets.forEach((ticket) => {
    const id = ticketStableId(ticket);
    if (id) remoteById.set(id, ticket);
    const key = ticketIdentityKey(ticket);
    if (key) remoteByKey.set(key, ticket);
  });
  const now = Date.now();
  const stillNeeded = readDeletedTicketTombstones().filter((entry) => {
    const age = now - (entry.at || 0);
    if (age > DELETED_TOMBSTONE_MAX_MS) return false;
    const remote = findRemoteTicketForTombstone(entry, remoteById, remoteByKey);
    if (!remote) {
      // Soft-delete already omitted from GET (or row gone) — tombstone not needed.
      return false;
    }
    if (cleanText(remote.Status) === SOFT_DELETED_STATUS) return true;
    // Live on sheet: keep only during the short post-delete race window.
    return age <= DELETED_TOMBSTONE_LIVE_RACE_MS;
  });
  writeDeletedTicketTombstones(stillNeeded);
}

function yieldToUi() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

function scheduleIdleWork(fn, timeoutMs = 1200) {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => {
      try { fn(); } catch (error) { console.error(error); }
    }, { timeout: timeoutMs });
    return;
  }
  window.setTimeout(() => {
    try { fn(); } catch (error) { console.error(error); }
  }, Math.min(timeoutMs, 200));
}

function getActiveTabName() {
  return document.querySelector(".tab-button.active")?.dataset.tab || "dashboard";
}

let secondaryPanelsRenderToken = 0;
let lastSheetRefreshAt = 0;
let bootRefreshInProgress = false;
let ticketTableLimit = TABLE_PAGE_SIZE;
let projectTableLimit = TABLE_PAGE_SIZE;
let lastRenderedTicketsSignature = "";
let lastFilterUiSignature = "";
let lastDashboardRecentToken = 0;
let renderTicketsDebounceTimer = 0;
let pendingRenderTicketsOptions = null;

function computeTicketsDataSignature(tickets) {
  const list = Array.isArray(tickets) ? tickets : [];
  let out = String(list.length);
  for (let i = 0; i < list.length; i += 1) {
    const ticket = list[i];
    out += `|${ticket.sheetRow || ""}:${ticket.Status || ""}:${ticket.Priority || ""}:${ticket.Owner || ""}:${ticket.Task || ""}:${ticket.Milestone || ""}:${ticket["End date"] || ""}:${ticket.parentSheetRow || ""}:${String(ticket.Notes || ticket.Remarks || "").length}:${String(ticket.NotesHtml || "").length}`;
  }
  return out;
}

function getFilterUiSignature() {
  return [
    ticketSearchFilter?.value || "",
    ticketSortFilter?.value || "",
    ticketStatusFilterPanel ? getMultiFilterValues(ticketStatusFilterPanel).join(",") : "",
    ticketOwnerFilterPanel ? getMultiFilterValues(ticketOwnerFilterPanel).join(",") : "",
    ticketTypeFilterPanel ? getMultiFilterValues(ticketTypeFilterPanel).join(",") : "",
    ticketCompanyFilterPanel ? getMultiFilterValues(ticketCompanyFilterPanel).join(",") : "",
    ticketPriorityFilterPanel ? getMultiFilterValues(ticketPriorityFilterPanel).join(",") : "",
    ticketBhanuFilterPanel ? getMultiFilterValues(ticketBhanuFilterPanel).join(",") : "",
    ticketRaisedByFilterPanel ? getMultiFilterValues(ticketRaisedByFilterPanel).join(",") : "",
    isMyFocusModeOn() ? "focus" : "",
    projectSearchFilter?.value || "",
    projectSortFilter?.value || "",
    projectStatusFilterPanel ? getMultiFilterValues(projectStatusFilterPanel).join(",") : "",
    projectOwnerFilterPanel ? getMultiFilterValues(projectOwnerFilterPanel).join(",") : "",
    projectRaisedByFilterPanel ? getMultiFilterValues(projectRaisedByFilterPanel).join(",") : "",
    projectTypeFilterPanel ? getMultiFilterValues(projectTypeFilterPanel).join(",") : "",
    projectCompanyFilterPanel ? getMultiFilterValues(projectCompanyFilterPanel).join(",") : "",
    projectPriorityFilterPanel ? getMultiFilterValues(projectPriorityFilterPanel).join(",") : ""
  ].join("|");
}

function resetTablePageLimits() {
  ticketTableLimit = TABLE_PAGE_SIZE;
  projectTableLimit = TABLE_PAGE_SIZE;
}

function scheduleRenderTickets(options = {}) {
  pendingRenderTicketsOptions = {
    ...(pendingRenderTicketsOptions || {}),
    ...options
  };
  if (options.immediate) {
    if (renderTicketsDebounceTimer) {
      window.clearTimeout(renderTicketsDebounceTimer);
      renderTicketsDebounceTimer = 0;
    }
    const opts = pendingRenderTicketsOptions || {};
    pendingRenderTicketsOptions = null;
    renderTickets(opts);
    return;
  }
  if (renderTicketsDebounceTimer) return;
  renderTicketsDebounceTimer = window.setTimeout(() => {
    renderTicketsDebounceTimer = 0;
    const opts = pendingRenderTicketsOptions || {};
    pendingRenderTicketsOptions = null;
    renderTickets(opts);
  }, 80);
}

function mergeRemoteTicketsWithLocal(remoteTickets) {
  const remote = Array.isArray(remoteTickets) ? remoteTickets : [];
  const localTickets = readTickets();
  const localBySheetRow = new Map();
  const localByTicketId = new Map();
  localTickets.forEach((ticket) => {
    const row = Number(ticket.sheetRow);
    if (row) localBySheetRow.set(row, ticket);
    const id = ticketStableId(ticket);
    if (id) localByTicketId.set(id, ticket);
  });

  if (!remote.length) {
    const existing = localTickets.filter((ticket) => cleanText(ticket.Task));
    if (existing.length) {
      return existing.map((ticket) => normalizeTicket(ticket));
    }
  }

  const merged = remote
    .filter((ticket) => !isDeletedTicketTombstone(ticket))
    .filter((ticket) => cleanText(ticket.Status) !== SOFT_DELETED_STATUS)
    .map((ticket, index) => mergeTicketFromSheet({
    ...ticket,
    sheetRow: ticket.sheetRow ?? index + 2
  }, index, localBySheetRow, localByTicketId));
  const mergedKeys = new Set(merged.map(ticketIdentityKey));
  const mergedIds = new Set(merged.map(ticketStableId).filter(Boolean));
  const now = Date.now();

  localTickets.forEach((local) => {
    if (!cleanText(local.Task)) return;
    if (cleanText(local.Status) === SOFT_DELETED_STATUS) return;
    const id = ticketStableId(local);
    if (id && mergedIds.has(id)) return;
    const key = ticketIdentityKey(local);
    if (!id && mergedKeys.has(key)) return;

    const pending = Number(local.pendingSheetSync) || 0;
    const isRecentPending = pending && (now - pending < UNSYNCED_LOCAL_RETENTION_MS);
    const isUnsynced = !Number(local.sheetRow);
    if (!isRecentPending && !isUnsynced) return;

    merged.push(normalizeTicket(local));
    mergedKeys.add(key);
    if (id) mergedIds.add(id);
  });

  return merged;
}

/**
 * Refresh fetch is slow. A Milestone Today / edit save can land in localStorage AFTER
 * mergeRemoteTicketsWithLocal already snapshot local state — writeTickets would then
 * clobber the newer pending Milestone. Re-read live locals and re-apply newer pending.
 */
function reapplyNewerLocalPendingEdits(mergedTickets) {
  const merged = Array.isArray(mergedTickets) ? mergedTickets : [];
  const liveTickets = readTickets();
  if (!liveTickets.length) return merged;

  const liveByRow = new Map();
  const liveById = new Map();
  liveTickets.forEach((ticket) => {
    const row = Number(ticket.sheetRow);
    if (row) liveByRow.set(row, ticket);
    const id = ticketStableId(ticket);
    if (id) liveById.set(id, ticket);
  });

  const now = Date.now();
  return merged.map((mergedTicket) => {
    const row = Number(mergedTicket.sheetRow);
    const id = ticketStableId(mergedTicket);
    const live = (id && liveById.get(id)) || (row && liveByRow.get(row)) || null;
    if (!live) return mergedTicket;

    const livePending = Number(live.pendingSheetSync) || 0;
    const mergedPending = Number(mergedTicket.pendingSheetSync) || 0;
    if (!(livePending > 0 && livePending > mergedPending)) return mergedTicket;

    const explicit = Array.isArray(live.pendingFields) && live.pendingFields.length > 0;
    const ageLimit = explicit ? PENDING_FIELD_SYNC_MAX_MS : PENDING_SYNC_TTL_MS;
    if (now - livePending >= ageLimit) return mergedTicket;

    // Same contract as mergeTicketFromSheet: [] means nothing left to protect.
    const remaining = stillPendingTicketFields(
      live,
      mergedTicket,
      Array.isArray(live.pendingFields) ? normalizePendingFieldsList(live.pendingFields) : null
    );
    if (!remaining.length) return mergedTicket;

    const preserveFields = {};
    remaining.forEach((field) => {
      if (field === "Priority") {
        preserveFields.Priority = normalizePriority(live.Priority);
        return;
      }
      if (field === "parentSheetRow") {
        preserveFields.parentSheetRow = live.parentSheetRow;
        return;
      }
      preserveFields[field] = live[field];
    });
    if (remaining.includes("Notes")) preserveFields.Remarks = live.Remarks || live.Notes;

    return normalizeTicket({
      ...mergedTicket,
      ...preserveFields,
      ticketId: ticketStableId(live) || ticketStableId(mergedTicket),
      pendingSheetSync: livePending,
      pendingFields: remaining
    });
  });
}

/** While Edit Ticket is open with dirty dates, treat those as live pending so refresh cannot wipe them. */
function stampOpenEditDirtyDatesOntoLiveTickets() {
  if (!isTicketEditModalOpen() || !activeEditTicket || !ticketEditDirtyFields.size) {
    return;
  }
  if (!ticketEditDirtyFields.has("Milestone")
    && !ticketEditDirtyFields.has("Start date")
    && !ticketEditDirtyFields.has("End date")) {
    return;
  }

  const sheetRow = Number(activeEditTicket.sheetRow) || Number(ticketEditSheetRow?.value) || 0;
  const patch = {
    ...activeEditTicket,
    sheetRow,
    pendingSheetSync: Date.now(),
    pendingFields: normalizePendingFieldsList([
      ...(activeEditTicket.pendingFields || []),
      ...[...ticketEditDirtyFields].filter((field) =>
        field === "Milestone" || field === "Start date" || field === "End date"
      )
    ])
  };
  ["Start date", "End date", "Milestone"].forEach((fieldName) => {
    if (!isTicketEditFieldDirty(fieldName)) return;
    const liveValue = ticketEditForm?.elements?.[fieldName]?.value;
    patch[fieldName] = canonicalizeTicketDate(liveValue || activeEditTicket[fieldName] || "") || "";
  });
  try {
    updateLocalTicket(normalizeTicket(patch), {
      allowCreate: false,
      pendingFields: patch.pendingFields
    });
  } catch (error) {
    console.warn("Could not stamp open edit dates before refresh.", error);
  }
}

const PENDING_SYNC_FIELD_KEYS = [
  "Task",
  "Priority",
  "Owner",
  "Assignees",
  "Raised By",
  "Status",
  "Type",
  "Start date",
  "End date",
  "Milestone",
  "Notes",
  "Remarks",
  "Bhanu List",
  "Outside Hours",
  "parentSheetRow",
  "Recurrence",
  "RecurrenceNext",
  "RecurrenceParentId",
  "Company"
];

function ticketFieldMatches(field, local, remote) {
  if (!local || !remote) return false;
  // lite GET omits Notes — never treat empty remote notes as a real mismatch.
  if ((field === "Notes" || field === "Remarks") && remote.notesOmitted) return true;
  switch (field) {
    case "Task":
      return cleanText(local.Task) === cleanText(remote.Task);
    case "Priority":
      return normalizePriority(local.Priority) === normalizePriority(remote.Priority);
    case "Owner":
      return cleanText(local.Owner) === cleanText(remote.Owner);
    case "Assignees":
      if (!Object.prototype.hasOwnProperty.call(remote, "Assignees") && !cleanText(remote.Assignees)) {
        return formatAssignees(local.Assignees || local.Owner) === formatAssignees(remote.Owner);
      }
      return formatAssignees(local.Assignees || local.Owner) === formatAssignees(remote.Assignees || remote.Owner);
    case "Raised By":
      return cleanText(local["Raised By"]) === cleanText(remote["Raised By"]);
    case "Status":
      return cleanText(local.Status) === cleanText(remote.Status);
    case "Type":
      return cleanText(local.Type) === cleanText(remote.Type);
    case "Start date":
      return ticketDatesMatch(local["Start date"], remote["Start date"]);
    case "End date":
      return ticketDatesMatch(local["End date"], remote["End date"]);
    case "Milestone":
      return ticketDatesMatch(local.Milestone, remote.Milestone);
    case "Notes":
    case "Remarks":
      return normalizeNotesForCompare(local) === normalizeNotesForCompare(remote);
    case "Bhanu List":
      return cleanText(local["Bhanu List"]) === cleanText(remote["Bhanu List"]);
    case "Outside Hours":
      return normalizeOutsideHoursFlag(local["Outside Hours"]) === normalizeOutsideHoursFlag(remote["Outside Hours"]);
    case "parentSheetRow":
      return Number(local.parentSheetRow || 0) === Number(remote.parentSheetRow || 0);
    case "Recurrence":
      return normalizeRecurrenceValue(local.Recurrence) === normalizeRecurrenceValue(remote.Recurrence);
    case "RecurrenceNext":
      return ticketDatesMatch(local.RecurrenceNext, remote.RecurrenceNext);
    case "RecurrenceParentId":
      return cleanText(local.RecurrenceParentId) === cleanText(remote.RecurrenceParentId);
    case "Company":
      // Older sheet responses have no Company column yet.
      if (!Object.prototype.hasOwnProperty.call(remote, "Company")) return true;
      return normalizeTicketCompanyCode(local.Company) === normalizeTicketCompanyCode(remote.Company);
    default:
      return cleanText(local[field]) === cleanText(remote[field]);
  }
}

function ticketCoreFieldsMatch(local, remote) {
  if (!local || !remote) return false;
  return PENDING_SYNC_FIELD_KEYS.every((field) => {
    if (field === "Remarks") return true; // covered by Notes compare
    return ticketFieldMatches(field, local, remote);
  });
}

function normalizePendingFieldsList(fields) {
  if (!Array.isArray(fields)) return [];
  const allowed = new Set(PENDING_SYNC_FIELD_KEYS);
  const seen = new Set();
  const out = [];
  fields.forEach((field) => {
    const key = String(field || "").trim();
    if (!key || !allowed.has(key) || seen.has(key)) return;
    seen.add(key);
    out.push(key);
    if (key === "Notes" && !seen.has("Remarks")) {
      seen.add("Remarks");
      out.push("Remarks");
    }
    if (key === "Remarks" && !seen.has("Notes")) {
      seen.add("Notes");
      out.push("Notes");
    }
  });
  return out;
}

function diffPendingTicketFields(before, after) {
  if (!after) return [];
  if (!before) return PENDING_SYNC_FIELD_KEYS.slice();
  return PENDING_SYNC_FIELD_KEYS.filter((field) => {
    if (field === "Remarks") return false;
    return !ticketFieldMatches(field, before, after);
  });
}

function stillPendingTicketFields(local, remote, pendingFields) {
  // null/undefined = legacy pending without a field list → protect every differing field.
  // Explicit [] = nothing left to protect.
  if (Array.isArray(pendingFields) && pendingFields.length === 0) return [];
  const tracked = pendingFields == null
    ? PENDING_SYNC_FIELD_KEYS.filter((field) => field !== "Remarks")
    : normalizePendingFieldsList(pendingFields);
  return tracked.filter((field) => {
    if (field === "Remarks") return false;
    return !ticketFieldMatches(field, local, remote);
  });
}

function mergeTicketFromSheet(remoteTicket, index, localBySheetRow = null, localByTicketId = null) {
  const sheetRow = remoteTicket.sheetRow ?? index + 2;
  const rowKey = Number(sheetRow);
  const remoteId = ticketStableId(remoteTicket);
  let local = null;
  if (remoteId && localByTicketId?.has(remoteId)) {
    local = localByTicketId.get(remoteId);
  } else if (localBySheetRow) {
    local = localBySheetRow.get(rowKey);
  } else {
    local = readTickets().find((ticket) => {
      if (remoteId && ticketStableId(ticket) === remoteId) return true;
      return Number(ticket.sheetRow) === rowKey;
    });
  }
  // lite GET skips Notes column — keep local remarks/screenshots until a full refresh.
  const notesOmitted = Boolean(remoteTicket.notesOmitted);
  const remoteNotesRaw = notesOmitted
    ? ""
    : [remoteTicket.Notes, remoteTicket.Remarks].filter(Boolean).join("\n");
  const localNotesRaw = local
    ? [local.Notes, local.Remarks].filter(Boolean).join("\n")
    : "";
  const notesRaw = notesOmitted && localNotesRaw ? localNotesRaw : remoteNotesRaw;
  const screenshotUrls = dedupeScreenshotUrls([
    ...(notesOmitted ? [] : collectTicketScreenshotUrls({ ...remoteTicket, NotesRaw: remoteNotesRaw })),
    ...collectTicketScreenshotUrls(local || {}),
    ...collectScreenshotUrlsFromHtml(local?.NotesHtml || "")
  ]);
  const notesHtml = ensureTicketNotesHtml(
    { NotesHtml: local?.NotesHtml || (notesOmitted ? "" : remoteTicket.NotesHtml) },
    screenshotUrls
  );

  const pending = Number(local?.pendingSheetSync) || 0;
  const rawPendingFields = local?.pendingFields;
  const hasExplicitPendingFields = Array.isArray(rawPendingFields) && rawPendingFields.length > 0;
  // Explicit pendingFields (e.g. Milestone from the M/Today action) stay protected until the
  // sheet GET matches — a short TTL was letting concurrent refreshes snap dates back.
  const pendingAgeLimit = hasExplicitPendingFields ? PENDING_FIELD_SYNC_MAX_MS : PENDING_SYNC_TTL_MS;
  const isRecentPending = pending > 0 && (Date.now() - pending < pendingAgeLimit);
  // Per-field pending: only keep local values that still differ from remote for fields
  // this client actually edited. Matching fields take remote so a Notes/Bhanu mismatch
  // cannot resurrect a stale Milestone/Status/Owner forever.
  const remainingPendingFields = (Boolean(local) && isRecentPending)
    ? stillPendingTicketFields(
      local,
      remoteTicket,
      Array.isArray(rawPendingFields) ? normalizePendingFieldsList(rawPendingFields) : null
    ).filter((field) => !(notesOmitted && (field === "Notes" || field === "Remarks")))
    : [];
  const preservePendingEdits = remainingPendingFields.length > 0;

  const preserveFields = {};
  if (preservePendingEdits) {
    const preserveKeys = new Set(remainingPendingFields);
    if (preserveKeys.has("Notes")) preserveKeys.add("Remarks");
    PENDING_SYNC_FIELD_KEYS.forEach((field) => {
      if (!preserveKeys.has(field)) return;
      if (field === "Priority") {
        preserveFields.Priority = normalizePriority(local.Priority);
        return;
      }
      if (field === "parentSheetRow") {
        preserveFields.parentSheetRow = local.parentSheetRow;
        return;
      }
      preserveFields[field] = local[field];
    });
    preserveFields.ticketId = local.ticketId || remoteTicket.ticketId;
    preserveFields.submissionId = local.submissionId;
    preserveFields.lastUpdated = local.lastUpdated;
    preserveFields.pendingFields = remainingPendingFields;
  }

  const notesFromLocal = notesOmitted && local && (
    cleanText(local.Notes) || cleanText(local.Remarks) || local.NotesHtml || screenshotUrls.length
  );
  const mergedNotes = notesFromLocal
    ? (local.Notes || local.Remarks || "")
    : (preservePendingEdits && remainingPendingFields.includes("Notes")
      ? String(local.Notes || local.Remarks || notesRaw || "")
      : (remoteTicket.Notes || remoteTicket.Remarks || notesRaw || ""));

  return normalizeTicket({
    ...remoteTicket,
    ...preserveFields,
    ticketId: preserveFields.ticketId || remoteTicket.ticketId || local?.ticketId || "",
    sheetRow,
    Notes: notesFromLocal ? (local.Notes || mergedNotes) : (preserveFields.Notes ?? remoteTicket.Notes ?? mergedNotes),
    Remarks: notesFromLocal ? (local.Remarks || local.Notes || mergedNotes) : (preserveFields.Remarks ?? remoteTicket.Remarks ?? mergedNotes),
    NotesRaw: preservePendingEdits && remainingPendingFields.includes("Notes")
      ? String(local.Notes || local.Remarks || notesRaw || "")
      : notesRaw,
    NotesHtml: notesFromLocal ? (local.NotesHtml || notesHtml) : notesHtml,
    ScreenshotUrls: screenshotUrls,
    pendingSheetSync: preservePendingEdits ? pending : 0,
    pendingFields: preservePendingEdits ? remainingPendingFields : [],
    closedOn: mergedClosedOn(local, remoteTicket, preservePendingEdits, remainingPendingFields),
    Company: cleanText(remoteTicket.Company)
      || cleanText(preserveFields.Company)
      || cleanText(local?.Company)
      || companyFromParentSheetRow(remoteTicket.parentSheetRow || local?.parentSheetRow)
      || "",
    Assignees: formatAssignees(
      preserveFields.Assignees
      || remoteTicket.Assignees
      || local?.Assignees
      || remoteTicket.Owner
      || local?.Owner
      || ""
    ),
    notesOmitted: undefined
  });
}

function ticketNotesIncludeDriveLinks(ticket) {
  return extractDriveLinksFromNotes(ticket).length > 0;
}

function ticketHasPendingScreenshotUploads(ticket) {
  if (!ticket) return false;
  return extractNoteAttachments(ticket.NotesHtml || "")
    .some((attachment) => /^data:image\//i.test(attachment.dataUrl || ""));
}

function ticketHasLocalScreenshotsOnly(ticket) {
  return ticketHasPendingScreenshotUploads(ticket);
}

async function autoUploadTicketScreenshots(ticket, identitySource = null) {
  if (!ticket?.sheetRow || !ticketHasPendingScreenshotUploads(ticket)) {
    return { ok: true, skipped: true };
  }

  if (!SHEET_WEB_APP_URL) {
    return { ok: false, error: "Sync is not configured." };
  }

  const attachments = extractNoteAttachments(ticket.NotesHtml || "");
  if (!attachments.length) {
    return { ok: true, skipped: true };
  }

  try {
    const notesBase = buildNotesTextForSheet({
      ...ticket,
      Notes: stripScreenshotMetadata(ticket.Notes),
      Remarks: stripScreenshotMetadata(ticket.Remarks)
    });
    const identity = rowIdentityFields(ticket, identitySource || ticket);
    const result = await postToSheetWithResponse({
      action: "uploadAttachments",
      sheetRow: ticket.sheetRow,
      Task: ticket.Task,
      Owner: ticket.Owner,
      ticketId: ticketStableId(ticket) || undefined,
      identityTask: identity.identityTask,
      identityOwner: identity.identityOwner,
      Notes: notesBase,
      Remarks: notesBase,
      attachments
    }, {
      expectedTicket: ticket
    });

    if (!result?.ok) {
      throw new Error(result?.error || "Screenshot upload failed.");
    }

    const uploadedCount = Number(result.uploadedCount) || 0;
    if (uploadedCount <= 0) {
      throw new Error(result?.error || "Screenshot upload did not save any files to Drive.");
    }

    if (result.notes) {
      applyDriveLinksToLocalTicket(ticket.sheetRow, result.notes);
    }

    const refreshed = findTicketBySheetRow(ticket.sheetRow);
    if (refreshed && !ticketHasPendingScreenshotUploads(refreshed)) {
      return { ok: true, uploadedCount };
    }

    return { ok: false, error: "Screenshot upload finished but local copies are still pending." };
  } catch (error) {
    console.error(error);
    return { ok: false, error };
  }
}

let screenshotSyncInProgress = false;

async function syncPendingScreenshotsToDrive(tickets = getValidTickets()) {
  if (!SHEET_WEB_APP_URL || screenshotSyncInProgress) return { uploaded: 0, failed: 0 };

  const pending = tickets.filter(ticketHasPendingScreenshotUploads);
  if (!pending.length) return { uploaded: 0, failed: 0 };

  screenshotSyncInProgress = true;
  setStatus("", `Uploading ${pending.length} screenshot${pending.length === 1 ? "" : "s"} to Google Drive...`);

  let uploaded = 0;
  let failed = 0;

  for (const ticket of pending) {
    const result = await autoUploadTicketScreenshots(ticket);
    if (result.skipped) continue;
    if (result.ok) uploaded += 1;
    else failed += 1;
  }

  screenshotSyncInProgress = false;

  if (uploaded) {
    renderTickets();
    setStatus("online", `Saved ${uploaded} screenshot${uploaded === 1 ? "" : "s"} to Google Drive`);
  } else if (failed) {
    setStatus("error", "Could not upload screenshots to Drive — run setupDriveAccess in Apps Script");
  }

  return { uploaded, failed };
}

async function verifyDriveUploadAfterSave(sheetRow) {
  if (!SHEET_WEB_APP_URL || !sheetRow) return;

  const ticket = findTicketBySheetRow(sheetRow);
  if (!ticket) return false;

  if (ticketHasPendingScreenshotUploads(ticket)) {
    const result = await autoUploadTicketScreenshots(ticket, activeEditTicket || ticket);
    if (result.ok && !result.skipped) {
      renderTickets();
      setStatus("online", "Screenshot saved to Google Drive");
      return true;
    }

    await refreshFromSheet({ skipScreenshotSync: true });
    const refreshed = findTicketBySheetRow(sheetRow);
    if (refreshed && !ticketHasPendingScreenshotUploads(refreshed)) {
      setStatus("online", "Screenshot saved to Google Drive");
      renderTickets();
      return true;
    }

    const detail = cleanText(result?.error?.message || result?.error || "");
    setStatus(
      "error",
      detail
        ? `Screenshot not saved to Drive — ${detail}`
        : "Screenshot saved locally but not on Drive — check Apps Script Drive setup"
    );
    return false;
  }

  return true;
}

function toScreenshotPreviewUrl(url) {
  const value = String(url || "").trim();
  const fileId = extractDriveFileId(value);
  if (fileId) return `https://drive.google.com/uc?export=view&id=${fileId}`;
  return value;
}

function toScreenshotThumbUrl(url) {
  const value = String(url || "").trim();
  const fileId = extractDriveFileId(value);
  if (fileId) return `https://drive.google.com/thumbnail?id=${fileId}&sz=w240`;
  return toScreenshotPreviewUrl(value);
}

function getTicketScreenshots(ticket) {
  const urls = collectTicketScreenshotUrls(ticket);
  if (urls.length) return urls;

  const labeledCount = ticketAttachmentLabelCount(ticket);
  if (labeledCount > 0 && ticket.NotesHtml) {
    return collectScreenshotUrlsFromHtml(ticket.NotesHtml);
  }

  return urls;
}

function getTicketRemarksText(ticket) {
  return normalizeNotesDisplayLineBreaks(
    stripPresentationTag(stripScreenshotMetadata(ticket.Remarks || ticket.Notes || ""))
  );
}

function renderNotesHtml(ticket) {
  const parts = ticket?.NotesHtml ? parseNotesHtmlParts(ticket.NotesHtml) : { text: "", textHtml: "" };
  const plain = normalizeNotesDisplayLineBreaks(parts.text || getTicketRemarksText(ticket));
  const richRaw = String(parts.textHtml || "").trim();
  const rich = collapseNotesRichHtml(richRaw);
  const richHasStrike = /<s[\s>]/i.test(rich);

  // Keep inline <s> strike; normalize breaks so lines stay separate without double-spacing.
  if (rich && richHasStrike) {
    return rich;
  }

  // Prefer plain text (+ durable ~~strike~~) → <br>/<s> so View survives sheet reload.
  if (plain) {
    return notesStrikeMarkdownToHtml(plain);
  }
  if (rich) {
    return rich;
  }
  return "";
}

function getTicketRemarksRichHtml(ticket) {
  return renderNotesHtml(ticket);
}

function hasImportantRemarks(ticket) {
  return getTicketRemarksText(ticket).toLowerCase().includes("important");
}

function remarksPreviewLineHtml(richHtml) {
  const source = String(richHtml || "");
  if (!source) return "";
  const doc = new DOMParser().parseFromString(`<div>${source}</div>`, "text/html");
  const walk = (node) => {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(String(node.nodeValue || "").replace(/\u00a0/g, " "));
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = String(node.tagName || "").toLowerCase();
    if (tag === "br") return " ";
    if (tag === "script" || tag === "style" || tag === "img") return "";
    const inner = [...node.childNodes].map(walk).join("");
    if (tag === "s" || tag === "strike" || tag === "del") return inner ? `<s>${inner}</s>` : "";
    return inner;
  };
  return walk(doc.body.firstChild).replace(/\s+/g, " ").trim();
}

function linkifyRemarksHtml(html) {
  return String(html || "").replace(/(<[^>]+>)|(https?:\/\/[^\s<]+)/gi, (match, tag, url) => {
    if (tag) return tag;
    const trimmed = url.replace(/[),.;:!?]+$/g, "");
    const trailing = url.slice(trimmed.length);
    if (!/^https?:\/\//i.test(trimmed)) return match;
    return `<a href="${trimmed}" target="_blank" rel="noopener noreferrer">${trimmed}</a>${trailing}`;
  });
}

let remarksPopoverEl = null;
let remarksPopoverAnchor = null;

function isRemarksPopoverOpen() {
  return Boolean(remarksPopoverEl && !remarksPopoverEl.hidden);
}

function ensureRemarksPopover() {
  if (remarksPopoverEl) return remarksPopoverEl;
  const el = document.createElement("div");
  el.className = "remarks-popover";
  el.hidden = true;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-labelledby", "remarksPopoverLabel");
  el.innerHTML = `
    <p class="remarks-popover-label" id="remarksPopoverLabel">Remarks</p>
    <div class="remarks-popover-body ticket-remarks-html"></div>
  `;
  document.body.appendChild(el);
  remarksPopoverEl = el;
  return el;
}

function closeRemarksPopover(options = {}) {
  const anchor = remarksPopoverAnchor;
  if (anchor) {
    anchor.classList.remove("is-open");
    anchor.setAttribute("aria-expanded", "false");
  }
  remarksPopoverAnchor = null;
  if (remarksPopoverEl) {
    remarksPopoverEl.hidden = true;
    const body = remarksPopoverEl.querySelector(".remarks-popover-body");
    if (body) body.innerHTML = "";
  }
  if (options.restoreFocus && anchor?.isConnected) anchor.focus();
}

function remarksAnchorInView(anchor) {
  if (!anchor?.isConnected) return false;
  const rect = anchor.getBoundingClientRect();
  if (rect.width <= 0 && rect.height <= 0) return false;
  const wrap = anchor.closest(".table-wrap");
  if (!wrap) return rect.bottom > 0 && rect.top < window.innerHeight;
  const bounds = wrap.getBoundingClientRect();
  return rect.bottom > bounds.top + 4 && rect.top < bounds.bottom - 4;
}

function positionRemarksPopover(anchor) {
  const pop = remarksPopoverEl;
  if (!pop || !anchor) return;
  const margin = 8;
  const rect = anchor.getBoundingClientRect();
  const popRect = pop.getBoundingClientRect();
  const width = popRect.width;
  const height = popRect.height;
  let left = rect.left;
  let top = rect.bottom + 6;
  if (left + width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - margin - width);
  }
  if (left < margin) left = margin;
  if (top + height > window.innerHeight - margin && rect.top - 6 - height >= margin) {
    top = rect.top - 6 - height;
  } else if (top + height > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - margin - height);
  }
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
}

function openRemarksPopover(anchor) {
  const ticket = findTicketBySheetRow(anchor?.dataset?.sheetRow);
  const text = ticket ? getTicketRemarksText(ticket) : "";
  const richHtml = ticket ? getTicketRemarksRichHtml(ticket) : "";
  if (!ticket || !text) {
    closeRemarksPopover();
    return;
  }
  const pop = ensureRemarksPopover();
  if (remarksPopoverAnchor && remarksPopoverAnchor !== anchor) {
    remarksPopoverAnchor.classList.remove("is-open");
    remarksPopoverAnchor.setAttribute("aria-expanded", "false");
  }
  const body = pop.querySelector(".remarks-popover-body");
  const fullHtml = richHtml || escapeHtml(text).replace(/\n/g, "<br>");
  if (body) body.innerHTML = linkifyRemarksHtml(fullHtml);
  remarksPopoverAnchor = anchor;
  anchor.classList.add("is-open");
  anchor.setAttribute("aria-expanded", "true");
  pop.hidden = false;
  pop.style.visibility = "hidden";
  positionRemarksPopover(anchor);
  pop.style.visibility = "";
}

function toggleRemarksPopover(anchor) {
  if (!anchor) return;
  if (isRemarksPopoverOpen() && remarksPopoverAnchor === anchor) {
    closeRemarksPopover();
    return;
  }
  openRemarksPopover(anchor);
}

function syncRemarksPopoverPosition() {
  if (!isRemarksPopoverOpen()) return;
  if (!remarksAnchorInView(remarksPopoverAnchor)) {
    closeRemarksPopover();
    return;
  }
  positionRemarksPopover(remarksPopoverAnchor);
}

function renderTicketRemarksCell(ticket) {
  const screenshots = getTicketScreenshots(ticket);
  const text = getTicketRemarksText(ticket);
  const richHtml = getTicketRemarksRichHtml(ticket);
  const localOnly = ticketHasLocalScreenshotsOnly(ticket);
  const labeledCount = ticketAttachmentLabelCount(ticket);
  const previewCount = screenshots.length || labeledCount;

  if (!text && !previewCount) {
    return '<span class="muted-text">—</span>';
  }

  const parts = [];
  const lineHtml = remarksPreviewLineHtml(richHtml) || (text ? escapeHtml(text) : "");
  if (text && lineHtml) {
    parts.push(`
      <button
        class="remarks-line-trigger"
        type="button"
        data-sheet-row="${escapeHtml(ticket.sheetRow)}"
        aria-haspopup="dialog"
        aria-expanded="false"
        aria-label="View remarks"
      >
        <span class="remarks-line-text ticket-remarks-html">${lineHtml}</span>
        <span class="remarks-view-cue">View</span>
      </button>
    `);
  }

  if (localOnly) {
    parts.push('<span class="local-screenshot-badge">Not on Drive yet</span>');
  }

  if (previewCount) {
    const previewLabel = previewCount > 1
      ? `Preview (${previewCount})`
      : "Preview";

    parts.push(`
      <div class="remarks-screenshots">
        <button
          class="screenshot-preview-btn"
          type="button"
          data-sheet-row="${ticket.sheetRow}"
          data-screenshot-index="0"
        >${previewLabel}</button>
      </div>
    `);
  }

  return `<div class="remarks-content remarks-content-compact">${parts.join("")}</div>`;
}

function renderScreenshotPreviewButton(ticket) {
  const screenshots = getTicketScreenshots(ticket);
  if (!screenshots.length) return "";

  const localOnly = ticketHasLocalScreenshotsOnly(ticket);
  const previewLabel = screenshots.length > 1
    ? `Preview (${screenshots.length})`
    : "Preview";
  const parts = [];

  if (localOnly) {
    parts.push('<span class="local-screenshot-badge">Not on Drive yet</span>');
  }

  parts.push(`
    <button
      class="screenshot-preview-btn"
      type="button"
      data-sheet-row="${ticket.sheetRow || ""}"
      data-screenshot-index="0"
    >${previewLabel}</button>
  `);

  return `<div class="remarks-screenshots dashboard-recent-screenshots">${parts.join("")}</div>`;
}

function updateScreenshotPreviewView() {
  const { urls, index } = screenshotPreviewState;
  if (!urls.length) return;

  const url = urls[index];
  const fileId = extractDriveFileId(url);
  const embedUrl = toScreenshotEmbedUrl(url);
  const localOnly = isDataImageUrl(url);

  if (screenshotPreviewNotice) {
    if (localOnly) {
      screenshotPreviewNotice.hidden = false;
      screenshotPreviewNotice.textContent = "Uploading screenshot to Google Drive...";
    } else {
      screenshotPreviewNotice.hidden = true;
      screenshotPreviewNotice.textContent = "";
    }
  }

  if (screenshotPreviewImage) {
    screenshotPreviewImage.hidden = true;
    screenshotPreviewImage.removeAttribute("src");
  }
  if (screenshotPreviewFrame) {
    screenshotPreviewFrame.hidden = true;
    screenshotPreviewFrame.removeAttribute("src");
  }
  if (screenshotPreviewFallback) {
    screenshotPreviewFallback.hidden = true;
  }

  if (fileId && screenshotPreviewFrame) {
    screenshotPreviewFrame.hidden = false;
    screenshotPreviewFrame.src = embedUrl;
  } else if (isDataImageUrl(url) && screenshotPreviewImage) {
    screenshotPreviewImage.hidden = false;
    screenshotPreviewImage.src = url;
    screenshotPreviewImage.onerror = () => {
      screenshotPreviewImage.hidden = true;
      if (screenshotPreviewFallback) screenshotPreviewFallback.hidden = false;
      if (screenshotPreviewOpenLink) screenshotPreviewOpenLink.href = url;
    };
  } else if (screenshotPreviewImage) {
    screenshotPreviewImage.hidden = false;
    screenshotPreviewImage.src = toScreenshotPreviewUrl(url);
    screenshotPreviewImage.onerror = () => {
      screenshotPreviewImage.hidden = true;
      if (screenshotPreviewFallback) screenshotPreviewFallback.hidden = false;
      if (screenshotPreviewOpenLink) screenshotPreviewOpenLink.href = url;
    };
  } else if (screenshotPreviewFallback) {
    screenshotPreviewFallback.hidden = false;
    if (screenshotPreviewOpenLink) screenshotPreviewOpenLink.href = url;
  }

  if (screenshotPreviewTitle) {
    screenshotPreviewTitle.textContent = screenshotPreviewState.title
      || (urls.length > 1 ? `Screenshot ${index + 1} of ${urls.length}` : "Screenshot Preview");
  }
  if (screenshotPreviewEyebrow) {
    screenshotPreviewEyebrow.textContent = screenshotPreviewState.eyebrow || "Attachment";
  }
  if (screenshotPreviewCounter) {
    screenshotPreviewCounter.textContent = `${index + 1} / ${urls.length}`;
    screenshotPreviewCounter.hidden = urls.length <= 1;
  }
  if (screenshotPreviewExternal) {
    if (fileId) {
      screenshotPreviewExternal.href = `https://drive.google.com/file/d/${fileId}/view`;
      screenshotPreviewExternal.textContent = "Open in Drive";
      screenshotPreviewExternal.hidden = false;
    } else {
      screenshotPreviewExternal.hidden = true;
    }
  }
  if (screenshotPreviewDownload) {
    const downloadUrl = toDriveDownloadUrl(url);
    if (downloadUrl) {
      screenshotPreviewDownload.href = downloadUrl;
      screenshotPreviewDownload.hidden = false;
    } else if (isDataImageUrl(url)) {
      screenshotPreviewDownload.href = url;
      screenshotPreviewDownload.setAttribute("download", "screenshot.png");
      screenshotPreviewDownload.hidden = false;
    } else {
      screenshotPreviewDownload.hidden = true;
      screenshotPreviewDownload.removeAttribute("download");
    }
  }
  if (screenshotPreviewPrev) {
    screenshotPreviewPrev.disabled = index <= 0;
    screenshotPreviewPrev.hidden = urls.length <= 1;
  }
  if (screenshotPreviewNext) {
    screenshotPreviewNext.disabled = index >= urls.length - 1;
    screenshotPreviewNext.hidden = urls.length <= 1;
  }
}

function openScreenshotPreview(urls, startIndex = 0, options = {}) {
  if (!screenshotPreviewModal || !urls.length) return;

  screenshotPreviewState = {
    urls,
    index: Math.max(0, Math.min(startIndex, urls.length - 1)),
    title: String(options.title || "").trim(),
    eyebrow: String(options.eyebrow || "Attachment").trim()
  };

  updateScreenshotPreviewView();
  screenshotPreviewModal.hidden = false;
  document.body.classList.add("modal-open");
}

function openScreenshotPreviewForTicket(sheetRow, startIndex = 0) {
  let ticket = findTicketBySheetRow(sheetRow);
  if (!ticket) return;

  let urls = getTicketScreenshots(ticket);
  if (!urls.length && ticket.NotesRaw) {
    urls = extractDriveLinksFromNotes({ Notes: ticket.NotesRaw, Remarks: ticket.NotesRaw });
  }
  if (!urls.length) return;

  openScreenshotPreview(urls, startIndex);
}

function closeScreenshotPreview() {
  if (!screenshotPreviewModal) return;
  screenshotPreviewModal.hidden = true;
  document.body.classList.remove("modal-open");
  screenshotPreviewState = { urls: [], index: 0, title: "", eyebrow: "Attachment" };
  if (screenshotPreviewImage) {
    screenshotPreviewImage.src = "";
    screenshotPreviewImage.hidden = false;
  }
  if (screenshotPreviewFrame) {
    screenshotPreviewFrame.removeAttribute("src");
    screenshotPreviewFrame.hidden = true;
  }
  if (screenshotPreviewFallback) screenshotPreviewFallback.hidden = true;
  if (screenshotPreviewNotice) {
    screenshotPreviewNotice.hidden = true;
    screenshotPreviewNotice.textContent = "";
  }
}

function bindScreenshotPreviewButtons(root = document) {
  root.querySelectorAll(".screenshot-preview-btn").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openScreenshotPreviewForTicket(
        button.dataset.sheetRow,
        Number(button.dataset.screenshotIndex || 0)
      );
    });
  });
}

function extractNoteAttachments(html) {
  if (!html) return [];

  const doc = new DOMParser().parseFromString(html, "text/html");
  return [...doc.querySelectorAll("img")]
    .map((image, index) => ({
      name: `screenshot-${index + 1}.jpg`,
      dataUrl: image.getAttribute("src") || ""
    }))
    .filter((attachment) => /^data:image\//i.test(attachment.dataUrl));
}

function buildScreenshotUploadPayload(ticket) {
  const attachments = extractNoteAttachments(ticket.NotesHtml || "");
  const notesText = buildNotesTextForSheet(ticket);
  const identity = rowIdentityFields(ticket);

  return {
    action: "uploadAttachments",
    sheetRow: ticket.sheetRow,
    Task: ticket.Task,
    Owner: ticket.Owner,
    ticketId: ticketStableId(ticket) || undefined,
    identityTask: identity.identityTask,
    identityOwner: identity.identityOwner,
    Notes: notesText,
    Remarks: notesText,
    attachments
  };
}

function rowIdentityFields(ticket, original = null) {
  const source = original || ticket || {};
  return {
    identityTask: cleanText(ticket?.identityTask || source.Task) || undefined,
    identityOwner: cleanText(ticket?.identityOwner || source.Owner) || undefined
  };
}

function buildTicketSheetPayload(ticket, options = {}) {
  const attachments = extractNoteAttachments(ticket.NotesHtml || "");
  const notesText = buildNotesTextForSheet(ticket);
  // Skip Drive uploads in the critical-path POST; screenshots upload after the row write.
  const includeAttachments = options.deferAttachments !== true;
  const identity = rowIdentityFields(ticket);
  const sheetRow = Number(ticket.sheetRow) || 0;

  const payload = {
    Task: ticket.Task,
    Priority: ticket.Priority,
    Owner: cleanText(ticket.Owner),
    Assignees: formatAssignees(ticket.Assignees || ticket.Owner),
    "Raised By": ticket["Raised By"],
    Status: ticket.Status,
    Type: ticket.Type,
    Company: getTicketCompany(ticket),
    "Start date": ticket["Start date"],
    "End date": ticket["End date"],
    Milestone: ticket.Milestone,
    parentSheetRow: Number(ticket.parentSheetRow) || 0,
    Recurrence: resolveTicketRecurrenceValue(ticket),
    RecurrenceNext: canonicalizeTicketDate(ticket.RecurrenceNext || ""),
    RecurrenceParentId: cleanText(ticket.RecurrenceParentId || ""),
    Notes: notesText,
    Remarks: notesText,
    "Bhanu List": ticket["Bhanu List"],
    "Outside Hours": normalizeOutsideHoursFlag(ticket["Outside Hours"]),
    ticketId: ticketStableId(ticket) || undefined,
    identityTask: identity.identityTask,
    identityOwner: identity.identityOwner,
    submissionId: cleanText(ticket.submissionId) || undefined,
    lastUpdated: cleanText(ticket.lastUpdated) || undefined,
    expectedStatus: cleanText(ticket.expectedStatus || ticket.lastKnownStatus) || undefined
  };

  if (completionTimestampHasTime(ticket.closedOn)) {
    payload.closedOn = cleanText(ticket.closedOn);
  }

  // Apps Script writes only these columns and keeps the rest from the live sheet row.
  const changedFields = normalizePendingFieldsList(options.changedFields);
  if (changedFields.length) {
    payload.changedFields = changedFields;
  }

  // Edits must always send updateTicket + sheetRow. Never omit action — Apps Script
  // used to append when action was missing, which duplicated rows on Task renames.
  if (sheetRow >= 2) {
    payload.sheetRow = sheetRow;
    payload.action = "updateTicket";
  } else if (options.forceUpdate === true) {
    // Caller required an update but has no row — leave action unset; sendTicketUpdateToSheet rejects.
    payload.sheetRow = sheetRow;
  }

  if (includeAttachments && attachments.length) {
    payload.attachments = attachments;
  }

  const user = Auth.currentUser();
  if (user) {
    payload.actorName = cleanText(user.name) || cleanText(user.username);
    payload.actorEmail = cleanText(user.email);
  }

  return payload;
}

function readTicketNotesEditor(editor) {
  if (!editor) {
    return { text: "", html: "", imageCount: 0, sheetText: "" };
  }

  const panel = getNotesAttachmentPanel(editor);
  const textHtml = readNotesEditorRichHtml(editor);
  const text = editor.innerText.replace(/\u00a0/g, " ").trim();
  const strikeMarkdown = notesRichHtmlToStrikeMarkdown(textHtml);
  const attachments = collectAttachmentsFromPanel(panel);
  const html = buildNotesHtmlFromParts({ text, textHtml }, attachments);

  return {
    text,
    html,
    imageCount: attachments.length,
    // Sheet stores ~~ markers (NotesHtml is client-only / dropped by Apps Script).
    sheetText: notesSheetText(strikeMarkdown || text)
  };
}

function syncTicketNotesHiddenInput(editor, hiddenInput) {
  if (!hiddenInput || !editor) return;
  const rich = readNotesEditorRichHtml(editor);
  hiddenInput.value = notesRichHtmlToStrikeMarkdown(rich)
    || editor.innerText.replace(/\u00a0/g, " ").trim();
}

function setTicketNotesEditorContent(editor, hiddenInput, ticket = {}) {
  if (!editor) return;

  const panel = getNotesAttachmentPanel(editor);
  let text = "";
  let textHtml = "";
  let attachments = [];

  if (ticket.NotesHtml) {
    const parts = parseNotesHtmlParts(ticket.NotesHtml);
    text = parts.text || stripScreenshotMetadata(getTicketRemarksText(ticket));
    textHtml = parts.textHtml || "";
    attachments = parts.attachments;
  } else {
    text = stripScreenshotMetadata(getTicketRemarksText(ticket));
  }

  // Sheet-backed ~~ markers win when NotesHtml has no <s> (common after refresh).
  if ((!textHtml || !/<s[\s>]/i.test(textHtml)) && notesTextHasStrikeMarkdown(text)) {
    textHtml = notesStrikeMarkdownToHtml(text);
  }

  attachments = dedupeNoteAttachments([
    ...attachments,
    ...attachmentsFromTicketNotes(ticket)
  ]);

  editor.innerHTML = "";
  if (textHtml) {
    editor.innerHTML = collapseNotesRichHtml(textHtml);
    normalizeNotesEditorDom(editor);
  } else if (text) {
    editor.textContent = text;
  }
  renderNotesAttachmentsPanel(panel, attachments, editor, hiddenInput);
  migrateInlineEditorImagesToPanel(editor, hiddenInput);
  syncTicketNotesHiddenInput(editor, hiddenInput);
}

function clearTicketNotesEditor(editor, hiddenInput) {
  if (editor) editor.textContent = "";
  const panel = getNotesAttachmentPanel(editor);
  if (panel) {
    panel.replaceChildren();
    panel.hidden = true;
    panel.classList.remove("has-attachments");
  }
  if (hiddenInput) hiddenInput.value = "";
}

function insertImageIntoNotesEditor(editor, hiddenInput, dataUrl) {
  addAttachmentToNotesEditor(editor, hiddenInput, { src: dataUrl, driveUrl: "" });
}

/** Longest-edge cap for pasted/dropped screenshots before upload (~1080p class). */
const IMAGE_COMPRESS_MAX_DIM = 1680;
const IMAGE_COMPRESS_QUALITY = 0.76;
let canvasWebpSupported = null;

function canvasSupportsWebp() {
  if (canvasWebpSupported != null) return canvasWebpSupported;
  try {
    canvasWebpSupported = document
      .createElement("canvas")
      .toDataURL("image/webp")
      .startsWith("data:image/webp");
  } catch (_error) {
    canvasWebpSupported = false;
  }
  return canvasWebpSupported;
}

function compressImageFile(file, maxDimension = IMAGE_COMPRESS_MAX_DIM, quality = IMAGE_COMPRESS_QUALITY) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const sourceDataUrl = String(reader.result || "");
      const image = new Image();
      image.onload = () => {
        const longest = Math.max(image.width || 1, image.height || 1);
        const scale = Math.min(1, maxDimension / longest);
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        // Already small enough — keep original bytes (avoids re-encoding tiny JPEGs).
        if (
          scale >= 1
          && file
          && Number(file.size) > 0
          && Number(file.size) <= 220000
          && /^image\/(jpeg|jpg|webp)$/i.test(String(file.type || ""))
        ) {
          resolve(sourceDataUrl);
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Could not prepare image canvas."));
          return;
        }
        context.drawImage(image, 0, 0, width, height);
        const mime = canvasSupportsWebp() ? "image/webp" : "image/jpeg";
        let compressed = canvas.toDataURL(mime, quality);
        // Prefer the smaller of WebP/JPEG when both are available.
        if (mime === "image/webp") {
          const jpegFallback = canvas.toDataURL("image/jpeg", quality);
          if (jpegFallback.length < compressed.length) compressed = jpegFallback;
        }
        // Never ship a "compressed" result larger than the source (rare for PNG→JPEG wins).
        resolve(compressed.length < sourceDataUrl.length ? compressed : sourceDataUrl);
      };
      image.onerror = () => reject(new Error("Could not load pasted image."));
      image.src = sourceDataUrl;
    };
    reader.onerror = () => reject(new Error("Could not read pasted image."));
    reader.readAsDataURL(file);
  });
}

async function handleTicketNotesPaste(event, editor, hiddenInput) {
  const items = event.clipboardData?.items;
  if (!items || !editor) return;

  const imageItem = [...items].find((item) => item.type.startsWith("image/"));
  if (!imageItem) return;

  event.preventDefault();

  const file = imageItem.getAsFile();
  if (!file) return;

  try {
    const dataUrl = await compressImageFile(file);
    insertImageIntoNotesEditor(editor, hiddenInput, dataUrl);
    syncTicketNotesHiddenInput(editor, hiddenInput);
  } catch (error) {
    console.error(error);
    alert("Could not paste that screenshot. Try a smaller image.");
  }
}

async function handleTicketNotesDrop(event, editor, hiddenInput) {
  const file = [...(event.dataTransfer?.files || [])].find((entry) => entry.type.startsWith("image/"));
  if (!file || !editor) return;

  event.preventDefault();
  editor.focus();

  try {
    const dataUrl = await compressImageFile(file);
    insertImageIntoNotesEditor(editor, hiddenInput, dataUrl);
    syncTicketNotesHiddenInput(editor, hiddenInput);
  } catch (error) {
    console.error(error);
    alert("Could not add that image. Try a smaller screenshot.");
  }
}

function markNotesEditorDirtyIfEditing(editor) {
  if (!editor) return;
  if (editor === ticketEditNotesEditor || editor.id === "ticketEditNotesEditor") {
    markTicketEditFieldDirty("Notes");
    markTicketEditFieldDirty("Remarks");
  }
}

function initTicketNotesEditor(editor, hiddenInput) {
  if (!editor || editor.dataset.notesReady === "true") return;
  editor.dataset.notesReady = "true";

  const toolbar = editor.parentElement?.querySelector(".ticket-notes-toolbar");
  toolbar?.querySelectorAll("[data-notes-format]").forEach((button) => {
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      applyNotesEditorFormat(editor, button.dataset.notesFormat);
      syncTicketNotesHiddenInput(editor, hiddenInput);
      markNotesEditorDirtyIfEditing(editor);
    });
  });

  editor.addEventListener("paste", (event) => {
    handleTicketNotesPaste(event, editor, hiddenInput);
  });

  editor.addEventListener("drop", (event) => {
    handleTicketNotesDrop(event, editor, hiddenInput);
  });

  editor.addEventListener("dragover", (event) => {
    if ([...(event.dataTransfer?.types || [])].includes("Files")) {
      event.preventDefault();
    }
  });

  editor.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "x") {
      event.preventDefault();
      applyNotesEditorFormat(editor, "strikeThrough");
      syncTicketNotesHiddenInput(editor, hiddenInput);
      markNotesEditorDirtyIfEditing(editor);
    }
  });

  editor.addEventListener("input", () => {
    syncTicketNotesHiddenInput(editor, hiddenInput);
    markNotesEditorDirtyIfEditing(editor);
  });

  editor.addEventListener("blur", () => {
    normalizeNotesEditorDom(editor);
    syncTicketNotesHiddenInput(editor, hiddenInput);
  });
}

function applyTicketNotesToPayload(payload, editor) {
  normalizeNotesEditorDom(editor);
  const notes = readTicketNotesEditor(editor);
  const attachmentLabel = notes.imageCount
    ? `[${notes.imageCount} screenshot${notes.imageCount === 1 ? "" : "s"} attached]`
    : "";
  const sheetNotes = notes.sheetText || attachmentLabel;
  return {
    ...payload,
    Notes: sheetNotes,
    NotesHtml: notes.html,
    // Same durable ~~ markers as Notes — Remarks is the display/sheet twin.
    Remarks: sheetNotes
  };
}

function updateRaisedBySuggestions(tickets) {
  if (!raisedBySuggestions) return;
  const names = [...new Set(tickets.map((ticket) => cleanText(ticket["Raised By"])).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  raisedBySuggestions.innerHTML = names
    .map((name) => `<option value="${escapeHtml(name)}"></option>`)
    .join("");
}

function escapeRegExp(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Unique Raised By names from tickets + current suggestion datalist (preserves first-seen casing). */
function getKnownRaisedByNames(tickets = null) {
  const sourceTickets = Array.isArray(tickets)
    ? tickets
    : (typeof getValidTickets === "function" ? getValidTickets() : []);
  const names = new Map();
  const addName = (raw) => {
    const name = cleanText(raw);
    if (!name) return;
    const key = name.toLowerCase();
    if (!names.has(key)) names.set(key, name);
  };
  sourceTickets.forEach((ticket) => addName(ticket?.["Raised By"]));
  if (raisedBySuggestions) {
    raisedBySuggestions.querySelectorAll("option").forEach((option) => addName(option.value));
  }
  return [...names.values()];
}

/**
 * Longest whole-word (case-insensitive) match of a known Raised By name inside Task text.
 * Multi-word names (e.g. "Suraj Pratap") win over shorter prefixes ("Suraj").
 */
function findRaisedByNameInTask(taskText, knownNames = getKnownRaisedByNames()) {
  const text = String(taskText || "");
  if (!text.trim() || !knownNames.length) return "";
  const sorted = [...knownNames].sort((a, b) => b.length - a.length || a.localeCompare(b));
  for (const name of sorted) {
    if (!name) continue;
    const pattern = new RegExp(`(^|[^A-Za-z0-9_])${escapeRegExp(name)}(?=$|[^A-Za-z0-9_])`, "i");
    if (pattern.test(text)) return name;
  }
  return "";
}

let ticketCreateRaisedByTouched = false;
let ticketCreateRaisedByAutoFilled = false;
let ticketEditRaisedByTouched = false;
let ticketEditRaisedByAutoFilled = false;
let raisedByAutoFillQuiet = false;

function resetTicketCreateRaisedByTracking() {
  ticketCreateRaisedByTouched = false;
  ticketCreateRaisedByAutoFilled = false;
}

function resetTicketEditRaisedByTracking() {
  ticketEditRaisedByTouched = false;
  ticketEditRaisedByAutoFilled = false;
}

function onRaisedByFieldManualInput(formKind) {
  if (raisedByAutoFillQuiet) return;
  const targetForm = formKind === "edit" ? ticketEditForm : form;
  const field = targetForm?.elements?.["Raised By"];
  const value = cleanText(field?.value);
  if (formKind === "edit") {
    if (!value) {
      ticketEditRaisedByTouched = false;
      ticketEditRaisedByAutoFilled = false;
    } else {
      ticketEditRaisedByTouched = true;
      ticketEditRaisedByAutoFilled = false;
    }
    return;
  }
  if (!value) {
    ticketCreateRaisedByTouched = false;
    ticketCreateRaisedByAutoFilled = false;
  } else {
    ticketCreateRaisedByTouched = true;
    ticketCreateRaisedByAutoFilled = false;
  }
}

function maybeAutofillRaisedByFromTask(formKind) {
  const targetForm = formKind === "edit" ? ticketEditForm : form;
  if (!targetForm) return;
  const raisedByField = targetForm.elements?.["Raised By"];
  const taskField = targetForm.elements?.Task;
  if (!raisedByField || !taskField) return;

  const touched = formKind === "edit" ? ticketEditRaisedByTouched : ticketCreateRaisedByTouched;
  const autoFilled = formKind === "edit" ? ticketEditRaisedByAutoFilled : ticketCreateRaisedByAutoFilled;
  if (touched) return;

  const current = cleanText(raisedByField.value);
  if (current && !autoFilled) return;

  const match = findRaisedByNameInTask(taskField.value);
  if (!match) return;
  if (current.toLowerCase() === match.toLowerCase()) {
    if (formKind === "edit") ticketEditRaisedByAutoFilled = true;
    else ticketCreateRaisedByAutoFilled = true;
    return;
  }

  raisedByAutoFillQuiet = true;
  raisedByField.value = match;
  raisedByAutoFillQuiet = false;
  if (formKind === "edit") {
    ticketEditRaisedByAutoFilled = true;
    ticketEditRaisedByTouched = false;
  } else {
    ticketCreateRaisedByAutoFilled = true;
    ticketCreateRaisedByTouched = false;
  }
}

function extractRemarks(ticket) {
  const candidates = [
    ticket.Notes,
    ticket.Remarks,
    ticket.note,
    ticket.comments
  ].map((value) => cleanNotesText(value)).filter(Boolean);

  const withScreenshotLinks = candidates.find((value) =>
    /Screenshot\s+\d+\s*:/i.test(value) || /drive\.google\.com/i.test(value)
  );
  if (withScreenshotLinks) {
    const text = stripScreenshotMetadata(withScreenshotLinks);
    if (text) return text;
    const linkCount = extractDriveLinksFromNotes({ Notes: withScreenshotLinks, Remarks: withScreenshotLinks }).length;
    if (linkCount) {
      return `[${linkCount} screenshot${linkCount === 1 ? "" : "s"} attached]`;
    }
  }

  const direct = candidates.find((value) => value.toLowerCase() !== "notes");
  if (direct) return direct;

  const bhanu = cleanText(ticket["Bhanu List"]);
  if (bhanu && !/^bhanu$/i.test(bhanu)) return bhanu;

  const imageCount = collectScreenshotUrlsFromHtml(ticket.NotesHtml).length;
  if (imageCount) {
    const text = stripScreenshotMetadata(cleanNotesText(ticket.Notes));
    if (text) return text;
    return `[${imageCount} screenshot${imageCount === 1 ? "" : "s"} attached]`;
  }
  return "";
}

function isPlaceholderDate(value) {
  const text = cleanText(value).toLowerCase();
  return !text || text === "m/d/yyyy" || text === "mm/dd/yyyy" || text === "notes" || text === "task";
}

function sanitizeDateField(value) {
  return isPlaceholderDate(value) ? "" : String(value || "").trim();
}

function normalizeTicket(ticket) {
  const notesRaw = String(
    ticket.NotesRaw
    || [ticket.Notes, ticket.Remarks].find((value) =>
      /Screenshot\s+\d+\s*:/i.test(String(value || "")) || /drive\.google\.com/i.test(String(value || ""))
    )
    || ""
  ).trim();
  const screenshotUrls = collectTicketScreenshotUrls({ ...ticket, NotesRaw: notesRaw });
  const notesHtml = ensureTicketNotesHtml(ticket, screenshotUrls);
  const remarks = extractRemarks({ ...ticket, NotesHtml: notesHtml });

  const normalizedType = cleanText(ticket.Type);
  return {
    Task: cleanText(ticket.Task),
    Priority: normalizePriority(ticket.Priority),
    Owner: cleanText(ticket.Owner) || primaryOwnerFromAssignees(ticket.Assignees || ticket.assignees),
    Assignees: formatAssignees(getTicketAssignees(ticket)),
    "Raised By": cleanText(ticket["Raised By"]),
    // Legacy Pending Approval heals to Completed (manager approval removed).
    Status: coerceStatusForTicketType(ticket.Status, normalizedType),
    Type: normalizedType,
    Company: normalizeTicketCompanyCode(ticket.Company || ticket.company),
    "Start date": canonicalizeTicketDate(ticket["Start date"]),
    "End date": canonicalizeTicketDate(ticket["End date"]),
    Milestone: canonicalizeTicketDate(ticket.Milestone),
    parentSheetRow: Number(ticket.parentSheetRow || ticket["Parent Sheet Row"]) || 0,
    Notes: remarks,
    Remarks: remarks,
    NotesHtml: notesHtml,
    NotesRaw: notesRaw,
    ScreenshotUrls: screenshotUrls,
    "Bhanu List": cleanText(ticket["Bhanu List"]),
    "Outside Hours": normalizeOutsideHoursFlag(ticket["Outside Hours"] || ticket.outsideHours),
    ticketId: cleanText(ticket.ticketId || ticket.TicketId || ticket["Ticket ID"] || ""),
    Recurrence: resolveTicketRecurrenceValue(ticket),
    RecurrenceNext: canonicalizeTicketDate(ticket.RecurrenceNext || ticket["Recurrence Next"] || ""),
    RecurrenceParentId: cleanText(
      ticket.RecurrenceParentId
      || ticket["Recurrence Parent Id"]
      || ticket.recurrenceParentId
      || ""
    ),
    submissionId: cleanText(ticket.submissionId || ""),
    sheetRow: Number(ticket.sheetRow) || 0,
    pendingSheetSync: Number(ticket.pendingSheetSync) || 0,
    pendingFields: normalizePendingFieldsList(ticket.pendingFields),
    createdOn: ticket.createdOn || "",
    lastUpdated: ticket.lastUpdated || "",
    closedOnRaw: cleanText(ticket.closedOnRaw || ticket.closedOn || ticket["Closed On"] || ""),
    closedOn: (() => {
      const raw = ticket.closedOnRaw || ticket.closedOn || ticket["Closed On"] || "";
      const status = cleanText(ticket.Status);
      const endDate = canonicalizeTicketDate(ticket["End date"]);
      // Soft repair on load: Completed + End Date ⇒ closedOn date follows End Date (time kept).
      if (statusClass(status) === "status-completed" && endDate) {
        return syncClosedOnDateFromEndDate(raw, endDate) || raw;
      }
      return raw;
    })()
  };
}

function parseTicketDate(value) {
  const text = cleanText(value);
  if (!text) return null;

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) {
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) {
    const parts = text.split("/").map(Number);
    if (parts[0] > 12) {
      const [day, month, year] = parts;
      return new Date(year, month - 1, day);
    }
    const [month, day, year] = parts;
    return new Date(year, month - 1, day);
  }

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function endOfTodayTimestamp() {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return today.getTime();
}

function dateHasTime(value, date) {
  return /T\d{2}:\d{2}/.test(String(value || ""))
    || date.getHours() !== 0
    || date.getMinutes() !== 0
    || date.getSeconds() !== 0;
}

function startOfTodayDate() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

const PERFORMANCE_PERIOD_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "last-month", label: "Last Month" },
  { id: "all", label: "All Time" }
];

let selectedPerformancePeriod = "today";

function getPerformancePeriodLabel(periodId = selectedPerformancePeriod) {
  return PERFORMANCE_PERIOD_OPTIONS.find((entry) => entry.id === periodId)?.label || "All Time";
}

function getPerformancePeriodRange(periodId = selectedPerformancePeriod) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (periodId === "all") {
    return { start: null, end: null };
  }

  if (periodId === "today") {
    return { start, end };
  }

  if (periodId === "yesterday") {
    start.setDate(start.getDate() - 1);
    end.setTime(start.getTime());
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (periodId === "week") {
    const day = start.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diffToMonday);
    end.setTime(start.getTime());
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (periodId === "month") {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (periodId === "last-month") {
    start.setMonth(start.getMonth() - 1, 1);
    end.setMonth(end.getMonth(), 0);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  return { start: null, end: null };
}

function dateInPerformancePeriod(date, periodId = selectedPerformancePeriod) {
  if (!date) return false;
  const { start, end } = getPerformancePeriodRange(periodId);
  if (!start && !end) return true;
  const time = date.getTime();
  if (start && time < start.getTime()) return false;
  if (end && time > end.getTime()) return false;
  return true;
}

// Employee Work period relevance: Origin (Start date) OR End date only.
// Milestone alone must NOT put a ticket in Today/period views (planning date ≠ work day).
// Type ("Daily - *"), closedOn, and createdOn alone do not qualify a ticket.
function ticketPeriodDateChecks(ticket) {
  return [
    { label: "Origin", date: parseTicketDate(ticket["Start date"]) },
    { label: "End", date: parseTicketDate(ticket["End date"]) }
  ];
}

function ticketPeriodDates(ticket) {
  return ticketPeriodDateChecks(ticket)
    .map((entry) => entry.date)
    .filter(Boolean);
}

function ticketRelevantInPeriod(ticket, periodId = selectedPerformancePeriod) {
  if (periodId === "all") return true;
  return ticketPeriodDates(ticket).some((date) => dateInPerformancePeriod(date, periodId));
}

function getTicketPeriodMatchLabel(ticket, periodId = selectedPerformancePeriod) {
  if (periodId === "all") return "";
  const match = ticketPeriodDateChecks(ticket).find((entry) =>
    dateInPerformancePeriod(entry.date, periodId)
  );
  return match?.label || "";
}

function filterTicketsByPerformancePeriod(tickets, periodId = selectedPerformancePeriod) {
  return tickets.filter((ticket) => ticketRelevantInPeriod(ticket, periodId));
}

function getPerformancePeriodStatusSortOrder(status) {
  const cls = statusClass(status);
  if (cls === "status-progress" || cls === "status-partial") return 0;
  if (cls === "status-blocked") return 1;
  if (cls === "status-approval") return 2;
  if (cls === "status-completed") return 3;
  if (cls === "status-pending") return 4;
  return 5;
}

function sortTicketsForPeriodDisplay(tickets) {
  return [...tickets].sort((a, b) => {
    const statusDiff = getPerformancePeriodStatusSortOrder(a.Status) - getPerformancePeriodStatusSortOrder(b.Status);
    if (statusDiff !== 0) return statusDiff;

    const priorityA = normalizePriority(a.Priority) === "80" ? 0 : 1;
    const priorityB = normalizePriority(b.Priority) === "80" ? 0 : 1;
    if (priorityA !== priorityB) return priorityA - priorityB;

    const dateA = parseTicketDate(getEffectiveMilestone(a))?.getTime() || 0;
    const dateB = parseTicketDate(getEffectiveMilestone(b))?.getTime() || 0;
    return dateA - dateB || String(a.Task || "").localeCompare(String(b.Task || ""));
  });
}

function setSelectedPerformancePeriod(periodId) {
  selectedPerformancePeriod = PERFORMANCE_PERIOD_OPTIONS.some((entry) => entry.id === periodId)
    ? periodId
    : "today";
  performancePeriodFilters?.querySelectorAll("[data-period]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.period === selectedPerformancePeriod);
  });
  syncSelectFilterPillStates();
}

function isSameCalendarDay(value) {
  const date = value instanceof Date ? value : parseTicketDate(value);
  if (!date) return false;
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day.getTime() === startOfTodayDate().getTime();
}

function ticketActivitySources(ticket) {
  return [
    { label: "Created", value: ticket.createdOn },
    { label: "Milestone", value: ticket.Milestone },
    { label: "End", value: ticket["End date"] }
  ]
    .map((entry) => ({ ...entry, date: parseTicketDate(entry.value) }))
    .filter((entry) => entry.date);
}

function ticketActivityTodayEntries(ticket) {
  return ticketActivitySources(ticket).filter((entry) => isSameCalendarDay(entry.date));
}

function ticketHasActivityToday(ticket) {
  return ticketActivityTodayEntries(ticket).length > 0;
}

function ticketTodayActivityTimestamp(ticket) {
  const entries = ticketActivityTodayEntries(ticket);
  if (!entries.length) return 0;

  const labelPriority = {
    Milestone: 50,
    Created: 40,
    End: 30
  };

  const best = entries.sort((a, b) =>
    (labelPriority[b.label] || 0) - (labelPriority[a.label] || 0)
  )[0];

  return (labelPriority[best.label] || 0) * 1000 + (ticket.sheetRow || 0);
}

function formatTodayActivityLabel(ticket) {
  const entries = ticketActivityTodayEntries(ticket);
  if (!entries.length) return "";

  const labelPriority = {
    Milestone: 50,
    Created: 40,
    End: 30
  };

  const best = entries.sort((a, b) =>
    (labelPriority[b.label] || 0) - (labelPriority[a.label] || 0)
  )[0];

  if (best.label === "Milestone") return "Milestone today";
  if (best.label === "Created") return "Created today";
  if (best.label === "End") return "End date today";
  return `${best.label} today`;
}

function getTodayActivityStatusSortOrder(status) {
  const cls = statusClass(status);
  // Ascending: Completed → In progress → Blocked → Not started → other
  if (cls === "status-completed") return 1;
  if (cls === "status-progress" || cls === "status-partial") return 2;
  if (cls === "status-blocked") return 3;
  if (cls === "status-pending") return 4;
  if (cls === "status-approval") return 5;
  return 6;
}

function getTodayActivityTickets(tickets) {
  return tickets
    .filter(ticketHasActivityToday)
    .sort((a, b) => {
      const statusDiff = getTodayActivityStatusSortOrder(a.Status) - getTodayActivityStatusSortOrder(b.Status);
      if (statusDiff !== 0) return statusDiff;
      return ticketTodayActivityTimestamp(b) - ticketTodayActivityTimestamp(a);
    });
}

function ticketLatestActivity(ticket) {
  const auditCandidates = [
    { label: "Updated", value: ticket.lastUpdated },
    { label: "Closed", value: deriveEffectiveCompletionStamp(ticket) || ticket.closedOn },
    { label: "Created", value: ticket.createdOn }
  ]
    .map((entry) => ({ ...entry, date: parseTicketDate(entry.value) }))
    .filter((entry) => entry.date);

  if (auditCandidates.length) {
    const best = auditCandidates.reduce((latest, entry) =>
      (entry.date.getTime() > latest.date.getTime() ? entry : latest)
    );

    return {
      timestamp: best.date.getTime() + (ticket.sheetRow || 0) * 0.001,
      label: best.label,
      raw: best.value,
      date: best.date,
      hasTime: dateHasTime(best.value, best.date)
    };
  }

  const now = endOfTodayTimestamp();
  const dateCandidates = [
    { label: "End", value: ticket["End date"] },
    { label: "Start", value: ticket["Start date"] },
    { label: "Milestone", value: ticket.Milestone }
  ]
    .map((entry) => ({ ...entry, date: parseTicketDate(entry.value) }))
    .filter((entry) => entry.date);

  if (dateCandidates.length) {
    const pastOrToday = dateCandidates.filter((entry) => entry.date.getTime() <= now);
    const pool = pastOrToday.length ? pastOrToday : dateCandidates;
    const best = pool.reduce((latest, entry) =>
      (entry.date.getTime() > latest.date.getTime() ? entry : latest)
    );

    return {
      timestamp: best.date.getTime() + (ticket.sheetRow || 0) * 0.001,
      label: best.label,
      raw: best.value,
      date: best.date,
      hasTime: dateHasTime(best.value, best.date)
    };
  }

  return {
    timestamp: (ticket.sheetRow || 0) * 1000,
    label: "Added",
    raw: "",
    date: null,
    hasTime: false
  };
}

function ticketLatestActivityTimestamp(ticket) {
  return ticketLatestActivity(ticket).timestamp;
}

function formatActivityTime(ticket) {
  const activity = ticketLatestActivity(ticket);
  if (!activity.date) {
    return activity.timestamp > 0 ? `Row ${ticket.sheetRow}` : "";
  }

  if (activity.hasTime) {
    return activity.date.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const activityDay = new Date(
    activity.date.getFullYear(),
    activity.date.getMonth(),
    activity.date.getDate()
  ).getTime();
  const diffDays = Math.floor((todayStart - activityDay) / 86400000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) return `${diffDays} days ago`;
  return formatDate(activity.raw);
}

function ticketRecentTimestamp(ticket) {
  const start = parseTicketDate(ticket["Start date"]);
  if (start) return start.getTime();
  return ticket.sheetRow || 0;
}

function ticketActivityTimestamp(ticket) {
  const start = parseTicketDate(ticket["Start date"]);
  const end = parseTicketDate(ticket["End date"]);
  const milestone = parseTicketDate(ticket.Milestone);

  if (start) return start.getTime();
  if (end) return end.getTime();
  if (milestone) return milestone.getTime();
  return ticket.sheetRow || 0;
}

function ticketActivityDate(ticket) {
  if (parseTicketDate(ticket["Start date"])) return ticket["Start date"];
  if (parseTicketDate(ticket["End date"])) return ticket["End date"];
  if (parseTicketDate(ticket.Milestone)) return ticket.Milestone;
  return "";
}

function ticketRecentDate(ticket) {
  return ticket["Start date"] || "";
}

function ticketMilestoneTimestamp(ticket) {
  const milestone = parseTicketDate(getEffectiveMilestone(ticket));
  return milestone ? milestone.getTime() : 0;
}

function isOpenTicket(ticket) {
  return !isTicketCompleted(ticket);
}

function getStatusSortOrder(status) {
  const cls = statusClass(status);
  if (cls === "status-completed") return 0;
  if (cls === "status-approval") return 1;
  if (cls === "status-progress" || cls === "status-partial") return 2;
  if (cls === "status-pending") return 3;
  if (cls === "status-blocked") return 4;
  return 5;
}

function isExactSapType(type) {
  return String(type || "").trim().toLowerCase() === "sap";
}

function isExactInfraType(type) {
  return String(type || "").trim().toLowerCase() === "infra";
}

function isExactMomType(type) {
  return String(type || "").trim().toLowerCase() === "mom";
}

function syncMomEditActionsVisibility() {
  const show = isExactMomType(ticketEditForm?.elements?.Type?.value || "");
  if (printMomEditButton) printMomEditButton.hidden = !show;
  if (emailMomEditButton) emailMomEditButton.hidden = !show;
}

function resolveEmailForPersonName(name) {
  const target = cleanText(name);
  if (!target) return "";

  const hierarchyMatch = readHierarchyRows().find((entry) =>
    matchesHierarchyIdentity(target, entry.user)
  );
  if (cleanText(hierarchyMatch?.email)) return cleanText(hierarchyMatch.email);

  try {
    const users = typeof Auth?.readUsers === "function" ? Auth.readUsers() : [];
    const userMatch = (Array.isArray(users) ? users : []).find((user) =>
      matchesHierarchyIdentity(target, user?.name)
      || matchesHierarchyIdentity(target, user?.username)
    );
    if (cleanText(userMatch?.email)) return cleanText(userMatch.email);
  } catch {
    // Auth users unavailable — fall through.
  }

  return "";
}

/** MOM Print/Email — same line-break rules as remarks View. */
function normalizeMomNotesLineBreaks(text) {
  return normalizeNotesDisplayLineBreaks(text);
}

function collectMomDetailsFromEditForm() {
  const formElement = ticketEditForm;
  const notes = readTicketNotesEditor(ticketEditNotesEditor);
  syncTicketNotesHiddenInput(ticketEditNotesEditor, ticketEditNotesInput);
  const type = cleanText(formElement?.elements?.Type?.value || activeEditTicket?.Type || "");
  // Prefer DOM walk (div/br → \n); never cleanText (collapses newlines).
  const notesFromDom = ticketEditNotesEditor
    ? htmlFragmentToNotesText(ticketEditNotesEditor)
    : "";
  // Prefer ~~-encoded sheet text so Print/Email match persisted strike after reload.
  const notesText = normalizeMomNotesLineBreaks(
    notes.sheetText
    || ticketEditNotesInput?.value
    || notesFromDom
    || notes.text
    || activeEditTicket?.Notes
    || activeEditTicket?.Remarks
    || ""
  );
  const notesHtml = String(notes.html || activeEditTicket?.NotesHtml || "").trim();
  const priorityRaw = formElement?.elements?.Priority?.value || activeEditTicket?.Priority || "";
  return {
    Task: cleanText(formElement?.elements?.Task?.value || activeEditTicket?.Task || ""),
    Type: type || "MOM",
    Status: cleanText(formElement?.elements?.Status?.value || activeEditTicket?.Status || ""),
    // Keep stored 80/20 for sync; display via formatPriorityLabel.
    Priority: normalizePriority(priorityRaw),
    PriorityLabel: formatPriorityLabel(priorityRaw) || formatPriorityLabel(normalizePriority(priorityRaw)) || "—",
    Owner: cleanText(formElement?.elements?.Owner?.value || activeEditTicket?.Owner || ""),
    "Raised By": cleanText(formElement?.elements?.["Raised By"]?.value || activeEditTicket?.["Raised By"] || ""),
    "Start date": canonicalizeTicketDate(formElement?.elements?.["Start date"]?.value || activeEditTicket?.["Start date"] || ""),
    "End date": canonicalizeTicketDate(formElement?.elements?.["End date"]?.value || activeEditTicket?.["End date"] || ""),
    Milestone: canonicalizeTicketDate(formElement?.elements?.Milestone?.value || activeEditTicket?.Milestone || ""),
    Notes: notesText,
    NotesHtml: notesHtml
  };
}

function formatMomFieldDate(value) {
  return formatDate(value) || "—";
}

/** Plain notes for MOM email/PDF — preserves each ticket line (1. / 2. etc.). */
function getMomNotesPlainText(details) {
  const fromNotes = normalizeMomNotesLineBreaks(details?.Notes || "");
  if (fromNotes) return fromNotes;
  const fromHtml = details?.NotesHtml
    ? htmlFragmentToNotesText(new DOMParser().parseFromString(String(details.NotesHtml), "text/html").body)
    : "";
  return normalizeMomNotesLineBreaks(fromHtml) || "";
}

/** Safe inline notes HTML for MOM print: text + <br> + <s> only (strike decoration). */
function sanitizeMomNotesInlineHtml(html) {
  const source = collapseNotesRichHtml(String(html || "").trim());
  if (!source) return "";
  const doc = new DOMParser().parseFromString(`<div>${source}</div>`, "text/html");
  const walk = (node) => {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(String(node.nodeValue || "").replace(/\u00a0/g, " "));
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = String(node.tagName || "").toLowerCase();
    if (tag === "br") return "<br>";
    if (tag === "script" || tag === "style" || tag === "img") return "";
    const inner = [...node.childNodes].map(walk).join("");
    if (tag === "s" || tag === "strike" || tag === "del" || nodeHasStrikeDecoration(node)) {
      return inner ? `<s>${inner}</s>` : "";
    }
    return inner;
  };
  return collapseNotesRichHtml(walk(doc.body.firstChild));
}

/** Rich notes for MOM Print — same <s> / ~~ strike source as the ticket remarks UI. */
function getMomNotesRichHtml(details) {
  let rich = "";
  if (details?.NotesHtml) {
    const parts = parseNotesHtmlParts(details.NotesHtml);
    rich = sanitizeMomNotesInlineHtml(parts.textHtml || "");
  }
  if (rich && /<s[\s>]/i.test(rich)) return rich;

  const plain = getMomNotesPlainText(details);
  if (!plain) return rich || "";
  // Sheet-backed ~~markdown~~ strike markers (NotesHtml is not stored server-side).
  return notesStrikeMarkdownToHtml(plain);
}

/** Plain notes for mailto — mark struck spans as ~~text~~ (clients can't CSS-strike). */
function getMomNotesPlainTextWithStrike(details) {
  const rich = getMomNotesRichHtml(details);
  if (!rich || !/<s[\s>]/i.test(rich)) {
    return getMomNotesPlainText(details);
  }
  const doc = new DOMParser().parseFromString(`<div>${rich}</div>`, "text/html");
  const walk = (node) => {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) {
      return String(node.nodeValue || "").replace(/\u00a0/g, " ");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = String(node.tagName || "").toLowerCase();
    if (tag === "br") return "\n";
    const inner = [...node.childNodes].map(walk).join("");
    if (tag === "s" || tag === "strike" || tag === "del") {
      return inner ? `~~${inner}~~` : "";
    }
    return inner;
  };
  return normalizeMomNotesLineBreaks(walk(doc.body.firstChild)) || getMomNotesPlainText(details);
}

/** Render notes as separate lines for PDF (matches ticket editor line breaks + strike). */
function buildMomNotesHtmlBlock(details) {
  const rich = getMomNotesRichHtml(details);
  if (!rich) {
    return `<div class="notes-body">—</div>`;
  }
  // One block per line so numbered items never club; keep inline <s> on struck text.
  const linesHtml = rich
    .split(/<br\s*\/?>/i)
    .map((line) => {
      const content = String(line || "").trim() ? line : "&nbsp;";
      return `<div class="notes-line">${content}</div>`;
    })
    .join("");
  return `<div class="notes-body">${linesHtml}</div>`;
}

function buildMomPlainSummary(details) {
  const notes = getMomNotesPlainTextWithStrike(details) || "—";
  const priorityLabel = details.PriorityLabel || formatPriorityLabel(details.Priority) || "—";
  return [
    "Minutes of Meeting (MOM)",
    "",
    `Task: ${details.Task || "—"}`,
    `Type: ${details.Type || "MOM"}`,
    `Status: ${details.Status || "—"}`,
    `Priority: ${priorityLabel}`,
    `Owner: ${details.Owner || "—"}`,
    `Raised By: ${details["Raised By"] || "—"}`,
    `Start Date: ${formatMomFieldDate(details["Start date"])}`,
    `End Date: ${formatMomFieldDate(details["End date"])}`,
    `Milestone: ${formatMomFieldDate(details.Milestone)}`,
    "",
    "Notes:",
    notes,
    "",
    `Generated ${new Date().toLocaleString()} · Tarmal IT Portal`
  ].join("\n");
}

/** Inclusive last-14-days window (today + prior 13 days) for MOM project-work section. */
function getMomProjectWorkLast14DaysRange() {
  const today = startOfTodayDate();
  const start = startOfTodayDate();
  start.setDate(start.getDate() - 13);
  return {
    startKey: formatLocalDateValue(start),
    endKey: formatLocalDateValue(today)
  };
}

/**
 * Exact Type SAP / Infra tickets completed in the last 14 days.
 * Excludes Daily - SAP / Daily - Infra. Uses effective completion date.
 */
function collectMomProjectWorkLast14Days() {
  const range = getMomProjectWorkLast14DaysRange();
  return applyTicketVisibilityFilter(readTickets().map(normalizeTicket))
    .filter((ticket) => {
      const type = ticket?.Type;
      if (!isExactSapType(type) && !isExactInfraType(type)) return false;
      return isTicketCompletedInDateRange(ticket, range);
    })
    .sort((a, b) => {
      const byDate = String(ticketCompletionSortKey(b) || "").localeCompare(String(ticketCompletionSortKey(a) || ""));
      if (byDate) return byDate;
      return cleanText(a?.Task).localeCompare(cleanText(b?.Task));
    });
}

function formatMomProjectCompletedDate(ticket) {
  const key = ticketCompletionDateKey(ticket);
  if (key) return formatMomFieldDate(key);
  const stamp = deriveEffectiveCompletionStamp(ticket);
  if (stamp) return formatCompletionStamp(stamp) || formatMomFieldDate(stamp);
  return formatMomFieldDate(ticket?.["End date"]);
}

function buildMomProjectWorkHtmlBlock() {
  const items = collectMomProjectWorkLast14Days();
  if (!items.length) {
    return `<div class="project-empty">No SAP or Infra project work completed in the last 14 days.</div>`;
  }
  const rows = items.map((ticket) => `
      <tr>
        <td>${escapeHtml(cleanText(ticket?.Task) || "—")}</td>
        <td>${escapeHtml(cleanText(ticket?.Type) || "—")}</td>
        <td>${escapeHtml(cleanText(ticket?.Owner) || "—")}</td>
        <td>${escapeHtml(formatMomProjectCompletedDate(ticket))}</td>
        <td>${escapeHtml(cleanText(ticket?.Status) || "—")}</td>
      </tr>`).join("");
  return `<table class="project-work" aria-label="Project work last 14 days">
    <thead>
      <tr>
        <th>Task</th>
        <th>Type</th>
        <th>Owner</th>
        <th>Completed</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rows}
    </tbody>
  </table>`;
}

function buildMomCompactHeaderHtml(details) {
  const priorityLabel = details.PriorityLabel || formatPriorityLabel(details.Priority) || "—";
  const chip = (label, value) => `
      <div class="meta-chip">
        <span class="meta-chip-label">${escapeHtml(label)}</span>
        <span class="meta-chip-value">${escapeHtml(value || "—")}</span>
      </div>`;
  return `<div class="meta-compact" aria-label="MOM details">
    <div class="meta-row">
      ${chip("Task", details.Task || "—")}
      ${chip("Type", details.Type || "MOM")}
      ${chip("Status", details.Status || "—")}
      ${chip("Priority", priorityLabel)}
    </div>
    <div class="meta-row">
      ${chip("Owner", details.Owner || "—")}
      ${chip("Raised By", details["Raised By"] || "—")}
      ${chip("Start", formatMomFieldDate(details["Start date"]))}
      ${chip("End", formatMomFieldDate(details["End date"]))}
      ${chip("Milestone", formatMomFieldDate(details.Milestone))}
    </div>
  </div>`;
}

function buildMomPrintHtml(details, options = {}) {
  const includeProjectWork = Boolean(options.includeProjectWork);
  const logoUrl = (() => {
    try {
      return new URL("./assets/tarmal-logo.png", window.location.href).href;
    } catch {
      return "./assets/tarmal-logo.png";
    }
  })();
  const title = details.Task ? `MOM — ${details.Task}` : "Minutes of Meeting";
  const notesBlock = buildMomNotesHtmlBlock(details);
  const headerBlock = buildMomCompactHeaderHtml(details);
  const projectWorkSection = includeProjectWork
    ? `<div class="section">
    <h2>Project work — last 14 days</h2>
    ${buildMomProjectWorkHtmlBlock()}
  </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: "Source Sans 3", "Segoe UI", Arial, sans-serif;
    color: #1f2937;
    font-size: 12px;
    line-height: 1.45;
    padding: 18px 22px 28px;
  }
  .brand-header { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
  .brand-logo { height: 42px; width: auto; }
  .brand-text { font-size: 13px; color: #64748b; }
  h1 { margin: 8px 0 4px; font-size: 22px; color: #0f172a; }
  .subtitle { margin: 0 0 12px; color: #64748b; font-size: 12px; }
  .meta-compact {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #f8fafc;
    padding: 8px 10px;
    margin-bottom: 14px;
  }
  .meta-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 6px 12px;
  }
  .meta-row + .meta-row {
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid #e2e8f0;
  }
  .meta-chip { min-width: 0; }
  .meta-chip-label {
    display: block;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #64748b;
    margin-bottom: 1px;
  }
  .meta-chip-value {
    display: block;
    font-size: 12px;
    color: #0f172a;
    word-break: break-word;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 14px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #334155;
  }
  .section { margin-top: 16px; }
  .notes-body {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 12px 14px;
    background: #fff;
    word-break: break-word;
  }
  .notes-body .notes-line {
    margin: 0;
    padding: 0;
    white-space: pre-wrap;
    word-break: break-word;
    min-height: 1.45em;
    line-height: 1.45;
  }
  .notes-body .notes-line + .notes-line { margin-top: 0.15em; }
  .notes-body s,
  .notes-body del,
  .notes-body strike {
    display: inline;
    margin: 0;
    padding: 0;
    line-height: inherit;
    vertical-align: baseline;
    text-decoration: line-through;
    text-decoration-thickness: 1.5px;
    color: #64748b;
  }
  .notes-body img { max-width: 100%; height: auto; }
  table.project-work {
    width: 100%;
    border-collapse: collapse;
    margin-top: 2px;
  }
  table.project-work th,
  table.project-work td {
    border: 1px solid #cbd5e1;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }
  table.project-work th {
    background: #f8fafc;
    color: #475569;
    font-weight: 600;
    font-size: 11px;
  }
  table.project-work td { font-size: 11px; }
  .project-empty {
    border: 1px dashed #cbd5e1;
    border-radius: 6px;
    padding: 10px 12px;
    color: #64748b;
    background: #fff;
  }
  .meta-footer { margin-top: 18px; color: #94a3b8; font-size: 10px; }
  .actions { margin-top: 16px; }
  .actions button {
    font: inherit;
    padding: 8px 14px;
    border: 1px solid #94a3b8;
    border-radius: 6px;
    background: #fff;
    cursor: pointer;
  }
  @media print {
    .actions { display: none !important; }
    body { padding: 0; }
  }
</style>
</head><body>
  <div class="brand-header">
    <img class="brand-logo" src="${escapeHtml(logoUrl)}" alt="Tarmal" onerror="this.style.display='none'">
    <div class="brand-text">Tarmal Wire Products Ltd · IT Portal</div>
  </div>
  <h1>Minutes of Meeting</h1>
  <p class="subtitle">MOM summary from Edit Ticket</p>
  ${headerBlock}
  <h2>Notes</h2>
  ${notesBlock}
  ${projectWorkSection}
  <p class="meta-footer">Generated ${escapeHtml(new Date().toLocaleString())}</p>
  <div class="actions">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body></html>`;
}

function openMomPrintOptionsModal() {
  if (!momPrintOptionsModal) return false;
  if (momPrintIncludeProjectWork) momPrintIncludeProjectWork.checked = false;
  momPrintOptionsModal.hidden = false;
  confirmMomPrintOptionsButton?.focus();
  return true;
}

function closeMomPrintOptionsModal() {
  if (!momPrintOptionsModal || momPrintOptionsModal.hidden) return;
  momPrintOptionsModal.hidden = true;
}

function printMomFromEdit() {
  const details = collectMomDetailsFromEditForm();
  if (!isExactMomType(details.Type)) {
    alert("Print is only available when Type is MOM.");
    return;
  }

  if (openMomPrintOptionsModal()) return;

  // Fallback if the options modal is missing from the page markup.
  executeMomPrint(details, false);
}

function executeMomPrintFromOptions() {
  const details = collectMomDetailsFromEditForm();
  if (!isExactMomType(details.Type)) {
    alert("Print is only available when Type is MOM.");
    closeMomPrintOptionsModal();
    return;
  }
  const includeProjectWork = Boolean(momPrintIncludeProjectWork?.checked);
  closeMomPrintOptionsModal();
  executeMomPrint(details, includeProjectWork);
}

function executeMomPrint(details, includeProjectWork = false) {
  const html = buildMomPrintHtml(details, { includeProjectWork });
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Pop-up blocked. Allow pop-ups for this site to print the MOM.");
    return;
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();

  const triggerPrint = () => {
    try {
      printWindow.focus();
      printWindow.print();
    } catch (error) {
      console.warn("MOM print failed:", error);
    }
  };

  if (printWindow.document.readyState === "complete") {
    window.setTimeout(triggerPrint, 120);
  } else {
    printWindow.addEventListener("load", () => window.setTimeout(triggerPrint, 80), { once: true });
    window.setTimeout(triggerPrint, 400);
  }
}

function emailMomFromEdit() {
  const details = collectMomDetailsFromEditForm();
  if (!isExactMomType(details.Type)) {
    alert("Email is only available when Type is MOM.");
    return;
  }

  const raisedByEmail = resolveEmailForPersonName(details["Raised By"]);
  const ownerEmail = resolveEmailForPersonName(details.Owner);
  const defaults = [...new Set([raisedByEmail, ownerEmail].filter(Boolean))];
  const promptDefault = defaults.join(", ");
  const promptMessage = defaults.length
    ? `Send MOM email to (comma-separated):\nDefault: Raised By / Owner`
    : "Enter recipient email(s) for this MOM (comma-separated):";
  const entered = window.prompt(promptMessage, promptDefault);
  if (entered === null) return;

  const recipients = String(entered)
    .split(/[;,]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (!recipients.length) {
    alert("Enter at least one recipient email address.");
    return;
  }

  const subject = `MOM: ${details.Task || "Minutes of Meeting"}`;
  let body = buildMomPlainSummary(details);
  // Keep mailto URLs within common client length limits.
  const maxBody = 1600;
  if (body.length > maxBody) {
    body = `${body.slice(0, maxBody)}\n\n…(notes truncated for email — use Print for the full MOM)`;
  }

  const mailto = `mailto:${recipients.join(",")}`
    + `?subject=${encodeURIComponent(subject)}`
    + `&body=${encodeURIComponent(body)}`;

  const opener = window.open(mailto, "_blank");
  if (!opener) {
    window.location.href = mailto;
  }
}

/** Create/edit Type select order (matches index.html). */
const TICKET_TYPE_OPTION_ORDER = ["Daily - Infra", "Daily - SAP", "SAP", "Infra", "MOM"];

/** Admin-level only may choose exact SAP / Infra at create (and when changing type). */
function canChooseProjectTaskTypes(user = Auth.currentUser()) {
  return Auth.isAdminLevelUser(user);
}

/** Map project SAP/Infra → Daily equivalents for non-admin create/duplicate. */
function fallbackTypeForNonAdmin(type) {
  if (isExactSapType(type)) return "Daily - SAP";
  if (isExactInfraType(type)) return "Daily - Infra";
  const text = cleanText(type);
  if (text && TICKET_TYPE_OPTION_ORDER.includes(text) && !isExactProjectType(text)) return text;
  return "Daily - Infra";
}

/**
 * Parent project Type → default child Type for new sub-tasks.
 * Exact "SAP" → "Daily - SAP"; exact "Infra" → "Daily - Infra".
 * Other parent types: no special mapping (empty string).
 */
function defaultChildTypeFromParentType(parentType) {
  if (isExactSapType(parentType)) return "Daily - SAP";
  if (isExactInfraType(parentType)) return "Daily - Infra";
  return "";
}

function resolveCreateFormParentTicket() {
  const parentRow = Number(ticketFormParentSheetRow?.value) || 0;
  if (!parentRow) return null;
  return findTicketBySheetRow(parentRow);
}

/** Prefill create-form Type from SAP/Infra parent. Returns the applied type or "". */
function applySubtaskTypeDefaultFromParent({ force = false } = {}) {
  const parent = resolveCreateFormParentTicket();
  if (!parent) return "";
  const childType = defaultChildTypeFromParentType(parent.Type);
  if (!childType) return "";
  const typeField = form?.elements?.Type;
  if (!typeField) return childType;
  const current = cleanText(typeField.value);
  if (!force && current) return current;
  syncTicketTypeSelectOptions(typeField, { mode: "create", currentType: childType });
  ticketCreateTypeTouched = true;
  return childType;
}

/**
 * Rebuild Type <select> options for create/edit.
 * Non-admin: Daily - Infra / Daily - SAP / MOM only.
 * Non-admin edit of existing SAP/Infra: keep current type only (cannot change to/from project).
 */
function syncTicketTypeSelectOptions(selectEl, { mode = "create", currentType = "" } = {}) {
  if (!selectEl) return "";
  const admin = canChooseProjectTaskTypes();
  const previous = cleanText(currentType) || cleanText(selectEl.value) || "Daily - Infra";
  let allowed;

  if (admin) {
    allowed = TICKET_TYPE_OPTION_ORDER.slice();
  } else if (mode === "edit" && isExactProjectType(previous)) {
    allowed = [previous];
  } else {
    allowed = TICKET_TYPE_OPTION_ORDER.filter((entry) => !isExactProjectType(entry));
  }

  const selected = admin
    ? (TICKET_TYPE_OPTION_ORDER.includes(previous) ? previous : "Daily - Infra")
    : (mode === "edit" && isExactProjectType(previous)
      ? previous
      : fallbackTypeForNonAdmin(previous));

  selectEl.innerHTML = allowed
    .map((entry) => `<option value="${escapeHtml(entry)}">${escapeHtml(entry)}</option>`)
    .join("");
  selectEl.value = allowed.includes(selected) ? selected : allowed[0] || "Daily - Infra";
  selectEl.disabled = false;
  return selectEl.value;
}

function assertCreatableTicketType(type) {
  if (isExactProjectType(type) && !canChooseProjectTaskTypes()) {
    return "Only Admin-level users can create SAP or Infra project tasks. Use Daily - SAP, Daily - Infra, or MOM.";
  }
  return "";
}

function assertEditableTicketType(nextType, previousType) {
  if (canChooseProjectTaskTypes()) return "";
  const next = cleanText(nextType);
  const prev = cleanText(previousType);
  if (isExactProjectType(next) && !isExactProjectType(prev)) {
    return "Only Admin-level users can change Type to SAP or Infra.";
  }
  if (!isExactProjectType(next) && isExactProjectType(prev)) {
    return "Only Admin-level users can change Type away from SAP or Infra project tasks.";
  }
  if (isExactProjectType(next) && isExactProjectType(prev) && next.toLowerCase() !== prev.toLowerCase()) {
    return "Only Admin-level users can change between SAP and Infra project types.";
  }
  return "";
}

/** Non-admin cannot delete exact SAP / Infra project tasks. */
function canDeleteTicket(ticket, user = Auth.currentUser()) {
  if (!canEditTickets()) return false;
  if (isExactProjectType(ticket?.Type) && !Auth.isAdminLevelUser(user)) return false;
  return true;
}

function isSapTypeTicket(ticket) {
  return isExactSapType(ticket?.Type);
}

function isInfraTypeTicket(ticket) {
  return isExactInfraType(ticket?.Type);
}

function isMomTypeTicket(ticket) {
  return isExactMomType(ticket?.Type);
}

function isProjectTypeTicket(ticket) {
  // Presentation / Projects board types (exact only — not Daily variants).
  // Approval still uses isExactProjectType (SAP / Infra only); MOM is not auto-gated.
  return isExactSapType(ticket?.Type) || isExactInfraType(ticket?.Type) || isExactMomType(ticket?.Type);
}

/** Normalize Presentation type value → "SAP" | "Infra" | "MOM" | "all". */
function normalizePresentationTypeFilter(value) {
  const raw = cleanText(value).toLowerCase();
  if (raw === "sap") return "SAP";
  if (raw === "infra") return "Infra";
  if (raw === "mom") return "MOM";
  return "all";
}

function sanitizePresentationTypeSelection(values) {
  const seen = new Set();
  const out = [];
  (Array.isArray(values) ? values : []).forEach((value) => {
    const normalized = normalizePresentationTypeFilter(value);
    if (normalized === "all" || seen.has(normalized)) return;
    seen.add(normalized);
    out.push(normalized);
  });
  return out;
}

function isDefaultPresentationTypeSelection(values) {
  const selected = sanitizePresentationTypeSelection(values);
  return selected.length === 2 && selected.includes("SAP") && selected.includes("Infra");
}

/** localStorage default / missing / invalid → SAP + Infra (MOM never implied). */
function loadStoredPresentationTypes() {
  try {
    const raw = localStorage.getItem(PRESENTATION_TYPE_FILTER_KEY);
    if (raw == null || raw === "") return DEFAULT_PRESENTATION_TYPES.slice();
    const parsed = JSON.parse(raw);
    const cleaned = sanitizePresentationTypeSelection(parsed);
    // Empty or legacy "all" storage → default non-MOM board.
    if (!cleaned.length) return DEFAULT_PRESENTATION_TYPES.slice();
    return cleaned;
  } catch {
    return DEFAULT_PRESENTATION_TYPES.slice();
  }
}

function persistPresentationTypes(types) {
  try {
    const cleaned = sanitizePresentationTypeSelection(types);
    localStorage.setItem(
      PRESENTATION_TYPE_FILTER_KEY,
      JSON.stringify(cleaned.length ? cleaned : DEFAULT_PRESENTATION_TYPES)
    );
  } catch {
    /* ignore quota / private mode */
  }
}

function updatePresentationTypeFilterLabel() {
  if (!presentationTypeFilterTrigger || !presentationTypeFilterPanel) return;
  const selected = sanitizePresentationTypeSelection(getMultiFilterValues(presentationTypeFilterPanel));
  let label = "SAP & Infra";
  if (selected.length === 1) label = selected[0];
  else if (isDefaultPresentationTypeSelection(selected) || !selected.length) label = "SAP & Infra";
  else if (selected.length === 3) label = "SAP, Infra & MOM";
  else label = selected.join(", ");
  presentationTypeFilterTrigger.textContent = label;
  const pill = presentationTypeFilterTrigger.closest(".filter-pill, .filters-mega-item");
  pill?.classList.toggle("is-active", Boolean(selected.length) && !isDefaultPresentationTypeSelection(selected));
}

function syncPresentationTypeSelectionFromDom({ persist = false, snapEmptyToDefault = false } = {}) {
  let selected = getActivePresentationTypeFilters();
  if (snapEmptyToDefault && !selected.length && presentationTypeFilterPanel) {
    setMultiFilterValues(presentationTypeFilterPanel, DEFAULT_PRESENTATION_TYPES);
    selected = DEFAULT_PRESENTATION_TYPES.slice();
  }
  selectedPresentationTypes = selected.length ? selected : DEFAULT_PRESENTATION_TYPES.slice();
  updatePresentationTypeFilterLabel();
  if (persist) persistPresentationTypes(selectedPresentationTypes);
  return selectedPresentationTypes;
}

/** Active Presentation types from the multi-select; empty = default (SAP + Infra, no MOM). */
function getActivePresentationTypeFilters() {
  if (presentationTypeFilterPanel) {
    return sanitizePresentationTypeSelection(getMultiFilterValues(presentationTypeFilterPanel));
  }
  return sanitizePresentationTypeSelection(selectedPresentationTypes);
}

function ticketMatchesPresentationType(ticket, typeFilters = getActivePresentationTypeFilters()) {
  const selected = Array.isArray(typeFilters)
    ? sanitizePresentationTypeSelection(typeFilters)
    : (() => {
        const single = normalizePresentationTypeFilter(typeFilters);
        return single === "all" ? [] : [single];
      })();
  // Empty selection → default SAP + Infra only (MOM never implied).
  const effective = selected.length ? selected : DEFAULT_PRESENTATION_TYPES;
  return effective.some((type) => {
    if (type === "SAP") return isExactSapType(ticket?.Type);
    if (type === "Infra") return isExactInfraType(ticket?.Type);
    if (type === "MOM") return isExactMomType(ticket?.Type);
    return false;
  });
}

function normalizePresentationPriorityFilter(value) {
  const text = cleanText(value).toLowerCase();
  if (!text || text === "all") return "all";
  if (text === "high" || text === "80") return "80";
  if (text === "low" || text === "20") return "20";
  return "all";
}

function syncPresentationFiltersFromDom() {
  syncPresentationTypeSelectionFromDom({ persist: false, snapEmptyToDefault: false });
  if (presentationOwnerFilter) {
    selectedPresentationOwner = cleanText(presentationOwnerFilter.value) || "all";
  }
  if (presentationPriorityFilter) {
    selectedPresentationPriority = normalizePresentationPriorityFilter(presentationPriorityFilter.value);
  }
}

function isPresentationEligible(ticket) {
  // Exact Type SAP / Infra / MOM only (not Daily - SAP / Daily - Infra).
  return isProjectTypeTicket(ticket);
}

function getProjectTickets(tickets = getValidTickets()) {
  const byRow = new Map();
  tickets.forEach((ticket) => {
    const row = Number(ticket.sheetRow);
    if (row) byRow.set(row, ticket);
  });

  return tickets.filter((ticket) => {
    if (isProjectTypeTicket(ticket)) return true;
    if (!isSubtaskTicket(ticket)) return false;
    const parent = byRow.get(Number(ticket.parentSheetRow));
    return Boolean(parent && isProjectTypeTicket(parent));
  });
}

function sortByStatusThenTask(a, b) {
  const statusDiff = getStatusSortOrder(a.Status) - getStatusSortOrder(b.Status);
  if (statusDiff !== 0) return statusDiff;
  return String(a.Task || "").localeCompare(String(b.Task || ""));
}

function sortTickets(tickets, sortKey = "recent", { includeCompleted = false } = {}) {
  const sorted = tickets.slice();

  switch (sortKey) {
    case "activity":
      return sorted.sort((a, b) => ticketLatestActivityTimestamp(b) - ticketLatestActivityTimestamp(a));
    case "oldest":
      return sorted.sort((a, b) => ticketActivityTimestamp(a) - ticketActivityTimestamp(b));
    case "priority-desc":
      return sorted.sort((a, b) => Number(b.Priority) - Number(a.Priority) || ticketRecentTimestamp(b) - ticketRecentTimestamp(a));
    case "priority-asc":
      return sorted.sort((a, b) => Number(a.Priority) - Number(b.Priority) || ticketRecentTimestamp(b) - ticketRecentTimestamp(a));
    case "task":
      return sorted.sort((a, b) => a.Task.localeCompare(b.Task));
    case "sheet":
      return sorted.sort((a, b) => (b.sheetRow || 0) - (a.sheetRow || 0));
    case "milestone-open-desc":
      return sorted
        .filter((ticket) => includeCompleted || isOpenTicket(ticket))
        .sort((a, b) => {
          const aToday = isMilestoneToday(a) ? 1 : 0;
          const bToday = isMilestoneToday(b) ? 1 : 0;
          if (bToday !== aToday) return bToday - aToday;
          return ticketMilestoneTimestamp(b) - ticketMilestoneTimestamp(a);
        });
    case "important-remarks-first":
      return sorted
        .filter((ticket) => includeCompleted || isOpenTicket(ticket))
        .sort((a, b) => {
          const aImportant = hasImportantRemarks(a) ? 1 : 0;
          const bImportant = hasImportantRemarks(b) ? 1 : 0;
          if (bImportant !== aImportant) return bImportant - aImportant;
          const aToday = isMilestoneToday(a) ? 1 : 0;
          const bToday = isMilestoneToday(b) ? 1 : 0;
          if (bToday !== aToday) return bToday - aToday;
          return ticketMilestoneTimestamp(b) - ticketMilestoneTimestamp(a);
        });
    case "sap-status":
      return sorted.filter(isSapTypeTicket).sort(sortByStatusThenTask);
    case "infra-status":
      return sorted.filter(isInfraTypeTicket).sort(sortByStatusThenTask);
    case "recent":
    default:
      return sorted.sort((a, b) => ticketRecentTimestamp(b) - ticketRecentTimestamp(a));
  }
}

function hierarchyRowsFromPortalUsers() {
  return readUsers()
    .filter((user) => user && user.active !== false)
    .map((user) => ({
      user: cleanText(user.name) || cleanText(user.username),
      manager: "",
      email: cleanText(user.email)
    }))
    .filter((entry) => entry.user);
}

function readHierarchyRows() {
  const saved = localStorage.getItem(HIERARCHY_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map((entry) => ({
          user: cleanText(entry.user),
          manager: cleanText(entry.manager),
          email: cleanText(entry.email)
        })).filter((entry) => entry.user);
      }
    } catch {
      // fall through to portal users
    }
  }
  const fromUsers = hierarchyRowsFromPortalUsers();
  if (fromUsers.length) return fromUsers;
  return FALLBACK_HIERARCHY.map((entry) => ({ ...entry }));
}

function writeHierarchyRows(rows) {
  if (!Array.isArray(rows) || !rows.length) return;
  localStorage.setItem(HIERARCHY_KEY, JSON.stringify(rows));
}

function normalizeHierarchyRows(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((entry) => ({
      user: cleanText(entry.user),
      manager: cleanText(entry.manager),
      email: cleanText(entry.email)
    }))
    .filter((entry) => entry.user);
}

function matchesHierarchyIdentity(sessionValue, hierarchyValue) {
  const a = cleanText(sessionValue).toLowerCase();
  const b = cleanText(hierarchyValue).toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  const aFirst = a.split(/\s+/)[0];
  const bFirst = b.split(/\s+/)[0];
  return aFirst === b || bFirst === a || a.startsWith(`${b} `) || b.startsWith(`${a} `);
}

function canEditOrgHierarchy(user = Auth.currentUser()) {
  if (!user) return false;
  if (Auth.isAdminLevelUser(user)) return true;
  return Boolean(user.rights?.manageUsers || Auth.findStoredUser?.(user)?.rights?.manageUsers);
}

function findHierarchyEntryForPortalUser(user, hierarchy = readHierarchyRows()) {
  if (!user) return null;
  const byName = hierarchy.find((entry) =>
    matchesHierarchyIdentity(user.name, entry.user)
    || matchesHierarchyIdentity(user.username, entry.user)
  );
  if (byName) return byName;
  const email = cleanText(user.email).toLowerCase();
  if (!email) return null;
  const emailMatches = hierarchy.filter((entry) => cleanText(entry.email).toLowerCase() === email);
  if (emailMatches.length !== 1) return null;
  const entry = emailMatches[0];
  if (matchesHierarchyIdentity(user.name, entry.user) || matchesHierarchyIdentity(user.username, entry.user)) {
    return entry;
  }
  return null;
}

function hierarchyUserNameForPortalUser(user, hierarchy = readHierarchyRows()) {
  const entry = findHierarchyEntryForPortalUser(user, hierarchy);
  return cleanText(entry?.user) || cleanText(user?.name) || cleanText(user?.username);
}

function managerNameForPortalUser(user, hierarchy = readHierarchyRows()) {
  return cleanText(findHierarchyEntryForPortalUser(user, hierarchy)?.manager);
}

function listOrgManagerChoices(excludeName = "", hierarchy = readHierarchyRows()) {
  const names = new Map();
  const addName = (raw) => {
    const name = cleanText(raw);
    if (!name || !isSelectableTicketOwner(name)) return;
    const key = name.toLowerCase();
    if (!names.has(key)) names.set(key, name);
  };
  hierarchy.forEach((entry) => addName(entry.user));
  readUsers().forEach((user) => {
    if (user?.active === false) return;
    addName(hierarchyUserNameForPortalUser(user, hierarchy) || user.name || user.username);
  });
  const exclude = cleanText(excludeName);
  return [...names.values()]
    .filter((name) => !exclude || (!matchesHierarchyIdentity(name, exclude) && name.toLowerCase() !== exclude.toLowerCase()))
    .sort((a, b) => a.localeCompare(b));
}

function managerAssignmentWouldCycle(userName, managerName, hierarchy = readHierarchyRows()) {
  const user = cleanText(userName);
  const manager = cleanText(managerName);
  if (!user || !manager) return false;
  if (matchesHierarchyIdentity(user, manager) || user.toLowerCase() === manager.toLowerCase()) return true;
  if (isHierarchyAncestor(user, manager, hierarchy)) return true;
  let current = hierarchy.find((entry) => matchesHierarchyIdentity(manager, entry.user));
  let guard = 0;
  while (current && guard < 20) {
    guard += 1;
    if (matchesHierarchyIdentity(current.user, user)) return true;
    const nextManager = cleanText(current.manager);
    if (!nextManager) return false;
    if (matchesHierarchyIdentity(nextManager, user)) return true;
    current = hierarchy.find((entry) => matchesHierarchyIdentity(nextManager, entry.user));
  }
  return false;
}

function managerSelectHtml(selectedManager, excludeName, selectClass = "user-manager-select") {
  const choices = listOrgManagerChoices(excludeName);
  const selected = cleanText(selectedManager);
  const options = [`<option value="">No manager</option>`].concat(
    choices.map((name) => {
      const isSelected = selected && (name === selected || matchesHierarchyIdentity(name, selected));
      return `<option value="${escapeHtml(name)}" ${isSelected ? "selected" : ""}>${escapeHtml(name)}</option>`;
    })
  );
  if (selected && !choices.some((name) => name === selected || matchesHierarchyIdentity(name, selected))) {
    options.push(`<option value="${escapeHtml(selected)}" selected>${escapeHtml(selected)}</option>`);
  }
  return `<select class="${escapeHtml(selectClass)}" aria-label="Manager for ${escapeHtml(excludeName)}">${options.join("")}</select>`;
}

function populateUserFormManagerSelect(selectedManager = "") {
  if (!userFormManager) return;
  const excludeName = cleanText(userForm?.elements?.name?.value);
  userFormManager.innerHTML = `<option value="">No manager (top of hierarchy)</option>`
    + listOrgManagerChoices(excludeName).map((name) => {
      const isSelected = selectedManager && (name === selectedManager || matchesHierarchyIdentity(name, selectedManager));
      return `<option value="${escapeHtml(name)}" ${isSelected ? "selected" : ""}>${escapeHtml(name)}</option>`;
    }).join("");
}

async function persistHierarchyRows(rows) {
  const previous = localStorage.getItem(HIERARCHY_KEY);
  const normalized = normalizeHierarchyRows(rows);
  writeHierarchyRows(normalized);
  if (typeof Auth.saveUserMaster_ === "function") {
    Auth.saveUserMaster_(normalized);
  }
  if (!SHEET_WEB_APP_URL) return { synced: false };
  if (typeof Auth.syncUserMasterToSheet !== "function") {
    throw new Error("User master sync is not available. Refresh the portal.");
  }
  try {
    return await Auth.syncUserMasterToSheet(normalized);
  } catch (error) {
    if (previous) localStorage.setItem(HIERARCHY_KEY, previous);
    else localStorage.removeItem(HIERARCHY_KEY);
    throw error;
  }
}

async function savePortalUserManager(user, managerName) {
  if (!canEditOrgHierarchy()) {
    throw new Error("Only administrators can change reporting managers.");
  }
  if (SHEET_WEB_APP_URL && !localStorage.getItem(HIERARCHY_KEY)) {
    throw new Error("UserMaster has not loaded yet. Refresh Users, then set the manager.");
  }
  const hierarchy = readHierarchyRows().map((entry) => ({ ...entry }));
  const userName = hierarchyUserNameForPortalUser(user, hierarchy);
  const manager = cleanText(managerName);
  if (!userName) throw new Error("User name is required.");
  if (manager && managerAssignmentWouldCycle(userName, manager, hierarchy)) {
    throw new Error("That manager would create a reporting cycle.");
  }
  const existing = findHierarchyEntryForPortalUser(user, hierarchy);
  if (existing) {
    existing.manager = manager;
    if (cleanText(user.email)) existing.email = cleanText(user.email);
  } else {
    hierarchy.push({
      user: userName,
      manager,
      email: cleanText(user.email)
    });
  }
  await persistHierarchyRows(hierarchy);
}

function orgHierarchyForest(hierarchy = readHierarchyRows()) {
  const entries = normalizeHierarchyRows(hierarchy);
  const byKey = new Map();
  entries.forEach((entry) => byKey.set(entry.user.toLowerCase(), entry));

  const children = new Map();
  const roots = [];
  entries.forEach((entry) => {
    const manager = cleanText(entry.manager);
    const managerEntry = manager
      ? entries.find((candidate) =>
        candidate.user.toLowerCase() === manager.toLowerCase()
        || matchesHierarchyIdentity(candidate.user, manager)
      )
      : null;
    if (!managerEntry || managerEntry.user.toLowerCase() === entry.user.toLowerCase()) {
      roots.push(entry);
      return;
    }
    const key = managerEntry.user.toLowerCase();
    if (!children.has(key)) children.set(key, []);
    children.get(key).push(entry);
  });

  const sortEntries = (list) => list.slice().sort((a, b) => a.user.localeCompare(b.user));
  return {
    roots: sortEntries(roots),
    childrenOf(name) {
      return sortEntries(children.get(cleanText(name).toLowerCase()) || []);
    }
  };
}

function orgHierarchyInitials(name) {
  const parts = cleanText(name).split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function orgHierarchyCardHtml(entry, forest, isRoot = false, cycleSkipped = false) {
  const reports = cycleSkipped ? [] : forest.childrenOf(entry.user);
  const managerLabel = cycleSkipped
    ? "Cycle skipped"
    : (cleanText(entry.manager) ? `Reports to ${cleanText(entry.manager)}` : "Top of hierarchy");
  const countLabel = reports.length === 1 ? "1 report" : `${reports.length} reports`;
  return `
    <div class="org-node${isRoot ? " org-node-root" : ""}">
      <span class="org-node-avatar" aria-hidden="true">${escapeHtml(orgHierarchyInitials(entry.user))}</span>
      <div class="org-node-copy">
        <strong>${escapeHtml(entry.user)}</strong>
        <small>${escapeHtml(managerLabel)}</small>
        ${reports.length ? `<span class="org-node-count">${escapeHtml(countLabel)}</span>` : ""}
      </div>
    </div>
  `;
}

function orgHierarchyForestIsLinear(forest) {
  const visit = (entry, trail) => {
    const key = cleanText(entry.user).toLowerCase();
    if (!key || trail.has(key)) return true;
    const nextTrail = new Set(trail);
    nextTrail.add(key);
    const reports = forest.childrenOf(entry.user);
    if (reports.length > 1) return false;
    return reports.every((child) => visit(child, nextTrail));
  };
  return forest.roots.every((root) => visit(root, new Set()));
}

function orgHierarchyLinearChain(root, forest) {
  const chain = [];
  let current = root;
  const trail = new Set();
  while (current) {
    const key = cleanText(current.user).toLowerCase();
    if (!key || trail.has(key)) break;
    trail.add(key);
    chain.push(current);
    current = forest.childrenOf(current.user)[0] || null;
  }
  return chain;
}

function renderOrgHierarchyNode(entry, forest, trail = new Set(), isRoot = false) {
  const key = cleanText(entry.user).toLowerCase();
  if (trail.has(key)) {
    return `<li role="treeitem">${orgHierarchyCardHtml(entry, forest, false, true)}</li>`;
  }
  const nextTrail = new Set(trail);
  nextTrail.add(key);
  const reports = forest.childrenOf(entry.user);
  const childHtml = reports.length
    ? `<ul role="group">${reports.map((child) => renderOrgHierarchyNode(child, forest, nextTrail, false)).join("")}</ul>`
    : "";
  return `
    <li role="treeitem"${reports.length ? ' aria-expanded="true"' : ""}>
      ${orgHierarchyCardHtml(entry, forest, isRoot)}
      ${childHtml}
    </li>
  `;
}

function renderOrgLinearChain(root, forest) {
  const chain = orgHierarchyLinearChain(root, forest);
  return `
    <ol class="org-linear-chain">
      ${chain.map((entry, index) => `
        <li role="treeitem">
          ${orgHierarchyCardHtml(entry, forest, index === 0)}
          ${index < chain.length - 1 ? `<span class="org-linear-link" aria-hidden="true"></span>` : ""}
        </li>
      `).join("")}
    </ol>
  `;
}

function renderOrgHierarchy() {
  if (!orgHierarchyTree) return;
  const forest = orgHierarchyForest();
  if (!forest.roots.length) {
    orgHierarchyTree.innerHTML = `<p class="org-tree-empty">No hierarchy rows yet. Add users and set a Manager.</p>`;
    return;
  }
  const linear = orgHierarchyForestIsLinear(forest);
  orgHierarchyTree.innerHTML = `
    <div class="org-chart${linear ? " org-chart-linear" : ""}" role="tree" aria-label="Organisational hierarchy">
      <div class="org-chart-forest">
        ${linear
          ? forest.roots.map((entry) => renderOrgLinearChain(entry, forest)).join("")
          : forest.roots.map((entry) => `<ul class="org-chart-tree">${renderOrgHierarchyNode(entry, forest, new Set(), true)}</ul>`).join("")}
      </div>
    </div>
  `;
}

function resolveHierarchyUser(user = Auth.currentUser()) {
  if (!user) return null;

  const hierarchy = readHierarchyRows();
  const byName = hierarchy.find((entry) =>
    matchesHierarchyIdentity(user.name, entry.user)
    || matchesHierarchyIdentity(user.username, entry.user)
  );
  if (byName) return byName;

  const email = cleanText(user.email).toLowerCase();
  if (!email) return null;
  const emailMatches = hierarchy.filter((entry) => cleanText(entry.email).toLowerCase() === email);
  if (emailMatches.length !== 1) return null;
  const entry = emailMatches[0];
  if (matchesHierarchyIdentity(user.name, entry.user) || matchesHierarchyIdentity(user.username, entry.user)) {
    return entry;
  }
  return null;
}

function getManagerForOwner(ownerName, hierarchy = readHierarchyRows()) {
  const ownerEntry = hierarchy.find((entry) => matchesHierarchyIdentity(ownerName, entry.user));
  if (!ownerEntry?.manager) return null;
  return hierarchy.find((entry) => matchesHierarchyIdentity(ownerEntry.manager, entry.user))
    || { user: ownerEntry.manager, email: "" };
}

function isPendingApprovalStatus(status) {
  return String(status || "").trim().toLowerCase() === "pending approval";
}

function canCurrentUserApproveTicket(ticket) {
  if (!isPendingApprovalStatus(ticket?.Status)) return false;
  // Approval gate is only for exact project SAP / Infra — never Daily-* / MOM.
  if (!isExactProjectType(ticket?.Type)) return false;
  const user = Auth.currentUser();
  if (!user) return false;
  const manager = getManagerForOwner(ticket.Owner);
  if (!manager) return true;
  const email = cleanText(user.email).toLowerCase();
  return matchesHierarchyIdentity(user.name, manager.user)
    || matchesHierarchyIdentity(user.username, manager.user)
    || (email && manager.email && email === manager.email.toLowerCase());
}

function actorIsOwnerManager(ownerName, user = Auth.currentUser()) {
  const owner = cleanText(ownerName);
  if (!owner || !user) return false;
  const hierarchy = readHierarchyRows();
  const ownerEntry = hierarchy.find((entry) => matchesHierarchyIdentity(owner, entry.user));
  if (!ownerEntry?.manager) return false;
  const manager = getManagerForOwner(owner, hierarchy);
  if (!manager?.user) return false;
  const actorName = cleanText(user?.name) || cleanText(user?.username);
  const actorEmail = cleanText(user?.email).toLowerCase();
  if (matchesHierarchyIdentity(actorName, manager.user)) return true;
  if (actorEmail && manager.email && actorEmail === manager.email.toLowerCase()) return true;
  return false;
}

function ownerRequiresManagerApproval(ownerName) {
  const owner = cleanText(ownerName);
  if (!owner) return false;
  const hierarchy = readHierarchyRows();
  const ownerEntry = hierarchy.find((entry) => matchesHierarchyIdentity(owner, entry.user));
  if (!ownerEntry?.manager) return false;
  const manager = getManagerForOwner(owner, hierarchy);
  return Boolean(manager?.user);
}

function isExactProjectType(type) {
  // Approval-gated / admin-create project types only:
  // trim + case-insensitive EXACT match on "SAP" or "Infra".
  // Never substring/includes — "Daily - SAP" / "Daily - Infra" / MOM must not match.
  return isExactSapType(type) || isExactInfraType(type);
}

function shouldRequireCompletionApproval(ticket, user = Auth.currentUser()) {
  // Manager completion approval removed — Completed is never gated to Pending Approval.
  void ticket;
  void user;
  return false;
}

function typeEnteredProjectType(nextType, previousType) {
  // Kept for callers; project-type-on-create approval is disabled (completion-only).
  return isExactProjectType(nextType) && !isExactProjectType(previousType);
}

function shouldRequireProjectTypeApproval(ticket, previousTicket = null, user = Auth.currentUser()) {
  // Approval is completion-only for SAP/Infra. Creating/changing Type no longer gates.
  void ticket;
  void previousTicket;
  void user;
  return false;
}

/** Always "" — completion/manager approval removed for all types including SAP/Infra. */
function getRequiredApprovalKind(ticket, previousTicket = null, user = Auth.currentUser()) {
  void ticket;
  void previousTicket;
  void user;
  return "";
}

function applyTicketApprovalPreview(ticket, previousTicket = null) {
  // Never rewrite Status to Pending Approval.
  void previousTicket;
  return ticket;
}

function applyCompletionApprovalPreview(ticket, previousTicket = null) {
  return applyTicketApprovalPreview(ticket, previousTicket);
}

/**
 * Legacy Pending Approval heals to Completed — approval gate removed for all types.
 */
function coerceStatusForTicketType(status, type) {
  void type;
  const next = cleanText(status);
  if (isPendingApprovalStatus(next)) return "Completed";
  return next;
}

function reconcileSyncedTicketStatus(ticket, result = {}, expected = {}) {
  const serverStatus = cleanText(result.status);
  const expectedStatus = cleanText(expected.Status);
  const effectiveType = cleanText(expected.Type || ticket?.Type);
  // Never accept a Pending Approval echo — completion is direct Completed.
  let resolved = "";
  if (serverStatus && expectedStatus && serverStatus !== expectedStatus) {
    if (/^pending approval$/i.test(serverStatus) && !/^pending approval$/i.test(expectedStatus)) {
      resolved = expectedStatus;
    } else if (expected.sheetRow || ticketStableId(expected)) {
      // Prefer the value we just saved — ack/status echo can lag and snap the UI back.
      resolved = expectedStatus;
    }
  }
  if (!resolved && serverStatus) {
    if (/^pending approval$/i.test(serverStatus)) {
      resolved = expectedStatus || "Completed";
    } else {
      resolved = serverStatus;
    }
  }
  if (!resolved) {
    resolved = cleanText(expected.Status || ticket.Status);
  }
  return coerceStatusForTicketType(resolved, effectiveType);
}

function populateTicketEditStatusSelect(ticket) {
  const statusSelect = ticketEditForm?.elements?.Status;
  if (!statusSelect) return;

  let currentStatus = String(ticket?.Status || "Not started").trim();
  // Legacy Pending Approval heals to Completed (approval gate removed).
  if (isPendingApprovalStatus(currentStatus)) {
    currentStatus = "Completed";
  }
  const options = ["Not started", "In progress", "Partial complete", "Completed", "Blocked"];

  statusSelect.innerHTML = options
    .map((status) => `<option>${escapeHtml(status)}</option>`)
    .join("");
  statusSelect.value = options.includes(currentStatus) ? currentStatus : "Not started";
  syncJuniorCompletionNote("edit", ticket);
}

function populateTicketEditApprovalNote(ticket) {
  if (!ticketEditApprovalNote) return;
  // Manager completion approval removed — never show the approval banner.
  void ticket;
  ticketEditApprovalNote.hidden = true;
  ticketEditApprovalNote.textContent = "";
}

function getDirectReports(managerName, hierarchy = readHierarchyRows()) {
  const manager = cleanText(managerName);
  if (!manager) return [];
  return hierarchy
    .filter((entry) => {
      const reportedTo = cleanText(entry.manager);
      if (!reportedTo) return false;
      return reportedTo.toLowerCase() === manager.toLowerCase()
        || matchesHierarchyIdentity(reportedTo, manager);
    })
    .map((entry) => entry.user);
}

function getTeamMembers(rootName, hierarchy = readHierarchyRows()) {
  const root = cleanText(rootName);
  if (!root) return [];

  const team = new Set([root]);
  const queue = [root];

  while (queue.length) {
    const manager = queue.shift();
    getDirectReports(manager, hierarchy).forEach((report) => {
      if (!team.has(report)) {
        team.add(report);
        queue.push(report);
      }
    });
  }

  return [...team];
}

function getAllHierarchyUsers(hierarchy = readHierarchyRows()) {
  return hierarchy.map((entry) => entry.user).filter(isSelectableTicketOwner);
}

const PARTIAL_COMPLETE_STATUS = "Partial complete";
const JUNIOR_COMPLETE_MESSAGE = "Junior assignees can update progress only. A senior assignee must mark this task Completed.";

function parseAssignees(value) {
  const text = Array.isArray(value) ? value.join(", ") : String(value || "");
  const seen = new Set();
  const names = [];
  text.split(/[,;|/]+/).forEach((part) => {
    const name = cleanText(part);
    if (!name) return;
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    names.push(name);
  });
  return names;
}

function formatAssignees(value) {
  return parseAssignees(value).join(", ");
}

function getTicketAssignees(ticket) {
  const fromField = parseAssignees(ticket?.Assignees || ticket?.assignees || "");
  if (fromField.length) return fromField;
  const owner = cleanText(ticket?.Owner);
  return owner ? [owner] : [];
}

function formatTicketAssignees(ticket) {
  const names = getTicketAssignees(ticket);
  return names.length ? names.join(", ") : cleanText(ticket?.Owner);
}

function ticketHasAssignee(ticket, ownerName) {
  const needle = cleanText(ownerName);
  if (!needle) return false;
  return getTicketAssignees(ticket).some((name) =>
    name.toLowerCase() === needle.toLowerCase() || matchesHierarchyIdentity(name, needle)
  );
}

function hierarchyDepth(userName, hierarchy = readHierarchyRows()) {
  let depth = 0;
  let current = hierarchy.find((entry) => matchesHierarchyIdentity(userName, entry.user));
  while (current?.manager && depth < 20) {
    depth += 1;
    const managerName = cleanText(current.manager);
    current = hierarchy.find((entry) => matchesHierarchyIdentity(managerName, entry.user));
  }
  return depth;
}

function primaryOwnerFromAssignees(names) {
  const list = parseAssignees(names);
  if (!list.length) return "";
  const hierarchy = readHierarchyRows();
  return list.slice().sort((left, right) => {
    const depthDiff = hierarchyDepth(left, hierarchy) - hierarchyDepth(right, hierarchy);
    if (depthDiff !== 0) return depthDiff;
    return String(left).localeCompare(String(right));
  })[0];
}

function isHierarchyAncestor(seniorName, juniorName, hierarchy = readHierarchyRows()) {
  const senior = cleanText(seniorName);
  const junior = cleanText(juniorName);
  if (!senior || !junior) return false;
  if (matchesHierarchyIdentity(senior, junior)) return false;
  let current = hierarchy.find((entry) => matchesHierarchyIdentity(junior, entry.user));
  let guard = 0;
  while (current?.manager && guard < 20) {
    guard += 1;
    if (matchesHierarchyIdentity(current.manager, senior)) return true;
    const managerName = cleanText(current.manager);
    current = hierarchy.find((entry) => matchesHierarchyIdentity(managerName, entry.user));
  }
  return false;
}

function canOverrideJuniorCompleteGate(user = Auth.currentUser()) {
  if (!user) return false;
  if (userHasFullAdminRights(user)) return true;
  return canMarkOutsideOfficeHours(user);
}

function currentUserIsJuniorOnTicket(ticket, user = Auth.currentUser()) {
  if (!user || canOverrideJuniorCompleteGate(user)) return false;
  const assignees = getTicketAssignees(ticket);
  if (assignees.length < 2) return false;
  const actorEntry = resolveHierarchyUser(user);
  const actorUser = cleanText(actorEntry?.user) || cleanText(user.name) || cleanText(user.username);
  if (!actorUser) return false;
  const actorEmail = cleanText(user.email).toLowerCase();
  const hierarchy = readHierarchyRows();
  return assignees.some((other) => {
    if (matchesHierarchyIdentity(actorUser, other)) return false;
    if (matchesHierarchyIdentity(user.name, other) || matchesHierarchyIdentity(user.username, other)) return false;
    if (actorEmail) {
      const otherEntry = hierarchy.find((entry) => matchesHierarchyIdentity(other, entry.user));
      if (otherEntry?.email && otherEntry.email.toLowerCase() === actorEmail) return false;
    }
    return isHierarchyAncestor(other, actorUser, hierarchy);
  });
}

function getJuniorCompletionError(ticket) {
  const status = cleanText(ticket?.Status);
  if (statusClass(status) !== "status-completed") return "";
  if (!currentUserIsJuniorOnTicket(ticket)) return "";
  return JUNIOR_COMPLETE_MESSAGE;
}

function ticketMatchesOwnerFilter(ticket, ownerValues) {
  if (!ownerValues?.length) return true;
  return ownerValues.some((owner) => ticketHasAssignee(ticket, owner));
}

function currentUserRaisedTicket(ticket, user = Auth.currentUser()) {
  if (!user) return false;
  const raised = getTicketRaisedByValue(ticket);
  if (!raised) return false;
  if (matchesHierarchyIdentity(raised, user.name) || matchesHierarchyIdentity(raised, user.username)) {
    return true;
  }
  const email = cleanText(user.email).toLowerCase();
  if (email && raised.toLowerCase() === email) return true;
  const entry = resolveHierarchyUser(user);
  return Boolean(entry && matchesHierarchyIdentity(raised, entry.user));
}

function isTicketVisibleToCurrentUser(ticket) {
  if (hasFullHierarchyAccess()) return true;
  if (getTicketAssignees(ticket).some((owner) => isOwnerVisibleToCurrentUser(owner))) return true;
  return currentUserRaisedTicket(ticket);
}

function syncJuniorCompletionNote(formKind, ticket) {
  const note = formKind === "edit" ? ticketEditJuniorNote : ticketCreateJuniorNote;
  const formElement = formKind === "edit" ? ticketEditForm : form;
  const statusSelect = formElement?.elements?.Status;
  const junior = currentUserIsJuniorOnTicket(ticket);
  if (note) {
    note.hidden = !junior;
    note.textContent = junior ? JUNIOR_COMPLETE_MESSAGE : "";
  }
  if (!statusSelect) return;
  [...statusSelect.options].forEach((option) => {
    if (String(option.value || option.textContent).trim().toLowerCase() === "completed") {
      option.disabled = junior;
    }
  });
}

function hasFullHierarchyAccess() {
  return Auth.isAdminLevelUser();
}

function collectTicketOwnerNames(tickets = readTickets().map(normalizeTicket)) {
  const owners = new Set();
  tickets.forEach((ticket) => {
    getTicketAssignees(ticket).forEach((owner) => {
      if (!owner || owner.toLowerCase() === "owner" || /^\*.*\*$/.test(owner)) return;
      owners.add(owner);
    });
  });
  return owners;
}

function getVisibleOwnerNames() {
  if (hasFullHierarchyAccess()) {
    const owners = new Set([
      ...getAllHierarchyUsers(),
      ...DEFAULT_TICKET_OWNERS.filter(isSelectableTicketOwner),
      ...collectTicketOwnerNames()
    ]);
    return [...owners].sort((a, b) => String(a).localeCompare(String(b)));
  }

  const hierarchyUser = resolveHierarchyUser();
  if (!hierarchyUser) {
    const sessionName = cleanText(Auth.currentUser()?.name);
    return sessionName && isSelectableTicketOwner(sessionName) ? [sessionName] : [];
  }

  return getTeamMembers(hierarchyUser.user)
    .filter(isSelectableTicketOwner)
    .sort((a, b) => String(a).localeCompare(String(b)));
}

function isOwnerVisibleToCurrentUser(owner) {
  const name = cleanText(owner);
  if (!name || name.toLowerCase() === "owner" || /^\*.*\*$/.test(name)) return false;
  if (hasFullHierarchyAccess()) return true;
  if (!isSelectableTicketOwner(name)) return false;

  return getVisibleOwnerNames().some((entry) =>
    entry.toLowerCase() === name.toLowerCase() || matchesHierarchyIdentity(entry, name)
  );
}

function applyTicketVisibilityFilter(tickets) {
  // Owner/team based only — never hide SAP/Infra project tickets from their non-admin owners.
  if (hasFullHierarchyAccess()) return tickets;
  return tickets.filter((ticket) => isTicketVisibleToCurrentUser(ticket));
}

function occurrenceIdentityKey(ticket) {
  const task = cleanText(ticket?.Task).toLowerCase().replace(/\s+/g, " ");
  const day = canonicalizeTicketDate(ticket?.["Start date"]);
  const type = cleanText(ticket?.Type).toLowerCase().replace(/\s+/g, " ");
  const owner = cleanText(ticket?.Owner).toLowerCase().replace(/\s+/g, " ");
  if (!task || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  return `${task}\n${day}\n${type}\n${owner}`;
}

function recurringLooseTaskKey(ticket) {
  return cleanText(ticket?.Task).toLowerCase().replace(/\s+/g, " ");
}

function recurringLooseOwnerKey(ticket) {
  return cleanText(ticket?.Owner).toLowerCase().replace(/\s+/g, " ");
}

function recurringLooseTypeKey(ticket) {
  return cleanText(ticket?.Type).toLowerCase().replace(/\s+/g, " ");
}

function listHasRecurringSeriesSibling(ticket, list) {
  const task = recurringLooseTaskKey(ticket);
  const owner = recurringLooseOwnerKey(ticket);
  const type = recurringLooseTypeKey(ticket);
  if (!task) return false;
  return (Array.isArray(list) ? list : []).some((entry) => (
    entry
    && cleanText(entry.Status) !== SOFT_DELETED_STATUS
    && recurringLooseTaskKey(entry) === task
    && recurringLooseOwnerKey(entry) === owner
    && recurringLooseTypeKey(entry) === type
    && (resolveTicketRecurrenceValue(entry) || cleanText(entry.RecurrenceParentId))
  ));
}

function recurringOpenSeriesGroupKey(ticket, list, byId) {
  if (!ticket) return "";
  const seriesLinked = Boolean(
    resolveTicketRecurrenceValue(ticket)
    || cleanText(ticket.RecurrenceParentId)
    || listHasRecurringSeriesSibling(ticket, list)
  );
  if (!seriesLinked) return "";
  const rootId = resolveRecurringSeriesRootId(ticket, byId);
  if (rootId && (cleanText(ticket.RecurrenceParentId) || resolveTicketRecurrenceValue(ticket))) {
    return `id:${rootId}`;
  }
  const task = recurringLooseTaskKey(ticket);
  const owner = recurringLooseOwnerKey(ticket);
  const type = recurringLooseTypeKey(ticket);
  if (!task) return "";
  return `loose:${task}\n${owner}\n${type}`;
}

function compareOpenRecurringNewestFirst(left, right) {
  const leftStart = canonicalizeTicketDate(left?.["Start date"]) || "";
  const rightStart = canonicalizeTicketDate(right?.["Start date"]) || "";
  if (leftStart !== rightStart) return leftStart < rightStart ? 1 : -1;
  return (Number(right?.sheetRow) || 0) - (Number(left?.sheetRow) || 0);
}

/**
 * Hide older open copies of the same recurring series. Tickets list shows
 * Milestone, so a rolled-over leftover and today's spawn look like twins even
 * when Start dates differ.
 */
function omitOlderOpenRecurringSeriesCopies(tickets) {
  const list = Array.isArray(tickets) ? tickets : [];
  const byId = buildTicketIdIndex(list);
  const groups = new Map();
  for (const ticket of list) {
    if (!ticket || cleanText(ticket.Status) === SOFT_DELETED_STATUS) continue;
    if (isTicketCompleted(ticket)) continue;
    if (Number(ticket.parentSheetRow) > 0) continue;
    const key = recurringOpenSeriesGroupKey(ticket, list, byId);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(ticket);
  }

  const hidden = new Set();
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const pool = members.slice().sort(compareOpenRecurringNewestFirst);
    const keeper = pool[0];
    for (const member of members) {
      if (member === keeper) continue;
      hidden.add(member);
    }
  }

  if (!hidden.size) return list;
  return list.filter((ticket) => !hidden.has(ticket));
}

/**
 * Hide open twins of a recurring occurrence (same task, start day, type, owner).
 * Keeps the row with Recurrence. Soft-deleted rows are already removed by the caller.
 * Also hides older open series copies whose Start day rolled off while Milestone stayed current.
 */
function omitDuplicateOpenRecurringTwins(tickets) {
  const list = Array.isArray(tickets) ? tickets : [];
  const groups = new Map();
  for (const ticket of list) {
    if (!ticket || cleanText(ticket.Status) === SOFT_DELETED_STATUS) continue;
    if (isTicketCompleted(ticket)) continue;
    if (Number(ticket.parentSheetRow) > 0) continue;
    const key = occurrenceIdentityKey(ticket);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(ticket);
  }

  const hidden = new Set();
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const seriesLinked = members.some((ticket) =>
      resolveTicketRecurrenceValue(ticket) || cleanText(ticket.RecurrenceParentId)
    );
    if (!seriesLinked) {
      const sample = members[0];
      const seriesHasRecurrence = listHasRecurringSeriesSibling(sample, list);
      if (!seriesHasRecurrence) continue;
    }

    const withRecurrence = members.filter((ticket) => resolveTicketRecurrenceValue(ticket));
    const pool = (withRecurrence.length ? withRecurrence : members).slice();
    pool.sort((left, right) => (Number(right.sheetRow) || 0) - (Number(left.sheetRow) || 0));
    const keeper = pool[0];
    for (const member of members) {
      if (member === keeper) continue;
      hidden.add(member);
    }
  }

  const deduped = hidden.size ? list.filter((ticket) => !hidden.has(ticket)) : list;
  return omitOlderOpenRecurringSeriesCopies(deduped);
}

function inheritOpenRecurringSeriesPriority(tickets) {
  const list = Array.isArray(tickets) ? tickets : [];
  for (const ticket of list) {
    if (!ticket || cleanText(ticket.Priority)) continue;
    if (!resolveTicketRecurrenceValue(ticket) && !cleanText(ticket.RecurrenceParentId)
      && !listHasRecurringSeriesSibling(ticket, list)) {
      continue;
    }
    const sibling = list.find((entry) => (
      entry
      && entry !== ticket
      && cleanText(entry.Status) !== SOFT_DELETED_STATUS
      && cleanText(entry.Priority)
      && recurringLooseTaskKey(entry) === recurringLooseTaskKey(ticket)
      && recurringLooseOwnerKey(entry) === recurringLooseOwnerKey(ticket)
      && recurringLooseTypeKey(entry) === recurringLooseTypeKey(ticket)
    ));
    if (sibling) ticket.Priority = sibling.Priority;
  }
  return list;
}

function getValidTickets() {
  const visible = inheritOpenRecurringSeriesPriority(applyTicketVisibilityFilter(
    readTickets()
      .map(normalizeTicket)
      .filter((ticket) => ticket.Task && cleanText(ticket.Status) !== SOFT_DELETED_STATUS)
  ));
  return omitDuplicateOpenRecurringTwins(visible);
}

function getMultiFilterValues(panel) {
  return [...panel.querySelectorAll("input[type='checkbox']:checked")].map((input) => input.value);
}

/** Status multi-select match — exact value first, then statusClass aliases (Complete/Completed/Done). */
function ticketMatchesSelectedStatuses(ticket, statusValues) {
  if (!Array.isArray(statusValues) || !statusValues.length) return true;
  const raw = ticket?.Status;
  if (statusValues.includes(raw)) return true;
  const ticketCls = statusClass(raw);
  return statusValues.some((value) => statusClass(value) === ticketCls);
}

function enforceSelectedStatuses(tickets, statusValues) {
  if (!Array.isArray(statusValues) || !statusValues.length) {
    return Array.isArray(tickets) ? tickets : [];
  }
  return (Array.isArray(tickets) ? tickets : []).filter((ticket) =>
    ticketMatchesSelectedStatuses(ticket, statusValues)
  );
}

function updateMultiFilterLabel(trigger, panel, defaultLabel, labelFormatter = null) {
  const selected = getMultiFilterValues(panel);
  if (!selected.length) {
    trigger.textContent = defaultLabel;
  } else {
    trigger.textContent = selected.length === 1
      ? (labelFormatter ? labelFormatter(selected[0]) : selected[0])
      : `${selected.length} selected`;
  }
  const pill = trigger?.closest?.(".filter-pill, .filters-mega-item");
  if (pill) pill.classList.toggle("is-active", selected.length > 0);
}

function setMultiFilterValues(panel, values = [], { caseInsensitive = false } = {}) {
  if (!panel) return;
  const wanted = new Set(
    (Array.isArray(values) ? values : [])
      .map((value) => cleanText(value))
      .filter(Boolean)
      .map((value) => (caseInsensitive ? value.toLowerCase() : value))
  );
  panel.querySelectorAll("input[type='checkbox']").forEach((input) => {
    const raw = cleanText(input.value);
    const key = caseInsensitive ? raw.toLowerCase() : raw;
    input.checked = wanted.has(key);
  });
}

function syncTicketFilterPillStates() {
  ticketMultiFilters.forEach(({ panel, trigger, defaultLabel, labelFormatter }) => {
    if (!panel || !trigger) return;
    updateMultiFilterLabel(trigger, panel, defaultLabel, labelFormatter || null);
  });
  const sortPill = document.querySelector('.filter-pill[data-filter-pill="sort"]');
  if (sortPill && ticketSortFilter) {
    sortPill.classList.toggle(
      "is-active",
      Boolean(ticketSortFilter.value) && ticketSortFilter.value !== DEFAULT_TICKET_SORT
    );
  }
  const searchWrap = document.querySelector(".ticket-filters--modern .filter-search-modern");
  if (searchWrap && ticketSearchFilter) {
    searchWrap.classList.toggle("is-active", Boolean(cleanText(ticketSearchFilter.value)));
  }
}

function getNewTicketOwners() {
  return ticketFormOwnerPanel ? getMultiFilterValues(ticketFormOwnerPanel).filter(Boolean) : [];
}

function getEditTicketAssignees() {
  return ticketEditOwnerPanel ? getMultiFilterValues(ticketEditOwnerPanel).filter(Boolean) : [];
}

function updateTicketEditOwnerLabel() {
  if (!ticketEditOwnerTrigger || !ticketEditOwnerPanel) return;
  updateMultiFilterLabel(ticketEditOwnerTrigger, ticketEditOwnerPanel, "Select assignees");
  const hiddenOwner = ticketEditForm?.elements?.Owner;
  if (hiddenOwner) {
    hiddenOwner.value = primaryOwnerFromAssignees(getEditTicketAssignees()) || "";
  }
}

function isSelectableTicketOwner(owner) {
  const name = String(owner || "").trim();
  return name && !EXCLUDED_TICKET_OWNERS.has(name);
}

function updateTicketFormOwnerLabel() {
  if (!ticketFormOwnerTrigger || !ticketFormOwnerPanel) return;
  updateMultiFilterLabel(ticketFormOwnerTrigger, ticketFormOwnerPanel, "Select assignees");
  if (ticketFormSubmitLabel && !ticketFormSubmitButton?.disabled) {
    ticketFormSubmitLabel.textContent = "Submit Ticket";
  }
}

let ticketSubmitProgressValue = 0;
let ticketSubmitProgressCreepTimer = null;

function stopTicketSubmitProgressCreep() {
  if (ticketSubmitProgressCreepTimer) {
    window.clearInterval(ticketSubmitProgressCreepTimer);
    ticketSubmitProgressCreepTimer = null;
  }
}

// Keeps the bar creeping toward `cap` while we wait on the network, so a slow
// Apps Script response doesn't look like a hang.
function startTicketSubmitProgressCreep(cap = 95, label = "") {
  stopTicketSubmitProgressCreep();
  ticketSubmitProgressCreepTimer = window.setInterval(() => {
    if (ticketSubmitProgressValue >= cap) {
      stopTicketSubmitProgressCreep();
      return;
    }
    setTicketSubmitProgress(ticketSubmitProgressValue + 1, label || undefined);
  }, 650);
}

function hideTicketSubmitProgress() {
  if (!ticketSubmitProgress) return;
  stopTicketSubmitProgressCreep();
  ticketSubmitProgressValue = 0;
  ticketSubmitProgress.hidden = true;
  ticketSubmitProgress.setAttribute("hidden", "");
  if (ticketSubmitProgressFill) ticketSubmitProgressFill.style.width = "0%";
  if (ticketSubmitProgressPercent) ticketSubmitProgressPercent.textContent = "0%";
  if (ticketSubmitProgressLabel) ticketSubmitProgressLabel.textContent = "Submitting...";
}

function showTicketSubmitProgress() {
  if (!ticketSubmitProgress) return;
  ticketSubmitProgress.hidden = false;
  ticketSubmitProgress.removeAttribute("hidden");
}

function setTicketSubmitProgress(percent, label = "") {
  if (!ticketSubmitProgress) return;
  // Never move backwards while the creep animation is running, so explicit
  // milestone updates (e.g. 85%) can't undo the creeping progress.
  const requested = Math.max(0, Math.min(100, Math.round(percent)));
  const value = ticketSubmitProgressCreepTimer
    ? Math.max(requested, ticketSubmitProgressValue)
    : requested;
  ticketSubmitProgressValue = value;
  showTicketSubmitProgress();
  if (ticketSubmitProgressFill) ticketSubmitProgressFill.style.width = `${value}%`;
  if (ticketSubmitProgressPercent) ticketSubmitProgressPercent.textContent = `${value}%`;
  if (label && ticketSubmitProgressLabel) ticketSubmitProgressLabel.textContent = label;
}

function startTicketSubmitProgress(label = "Preparing tickets...") {
  stopTicketSubmitProgressCreep();
  ticketSubmitProgressValue = 0;
  if (ticketFormSubmitButton) {
    ticketFormSubmitButton.disabled = true;
    ticketFormSubmitButton.classList.add("is-loading");
  }
  form?.classList.add("ticket-form-submitting");
  showTicketSubmitProgress();
  setTicketSubmitProgress(8, label);
}

function finishTicketSubmitProgress(success = true) {
  stopTicketSubmitProgressCreep();
  if (success) {
    setTicketSubmitProgress(100, "Done");
  }

  const delay = success ? 450 : 0;
  window.setTimeout(() => {
    hideTicketSubmitProgress();
    if (ticketFormSubmitButton) {
      ticketFormSubmitButton.disabled = false;
      ticketFormSubmitButton.classList.remove("is-loading");
    }
    form?.classList.remove("ticket-form-submitting");
    updateTicketFormOwnerLabel();
  }, delay);
}

function resetTicketSubmitProgress(message = "Submission failed") {
  if (ticketSubmitProgressLabel) ticketSubmitProgressLabel.textContent = message;
  if (ticketSubmitProgressFill) ticketSubmitProgressFill.style.width = "0%";
  finishTicketSubmitProgress(false);
}

function populateTicketFormOwners(tickets = getValidTickets()) {
  if (!ticketFormOwnerPanel || !ticketFormOwnerTrigger) return;

  const owners = [...new Set([
    ...getVisibleOwnerNames(),
    ...tickets.flatMap((ticket) => getTicketAssignees(ticket)).filter(isOwnerVisibleToCurrentUser)
  ])].filter(isOwnerVisibleToCurrentUser).sort((a, b) => String(a).localeCompare(String(b)));
  const selected = new Set(getNewTicketOwners());

  ticketFormOwnerPanel.innerHTML = owners.map((owner) => `
    <label class="multi-select-option">
      <input type="checkbox" value="${escapeHtml(owner)}" ${selected.has(owner) ? "checked" : ""}>
      <span>${escapeHtml(owner)}</span>
    </label>
  `).join("");

  ticketFormOwnerPanel.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.addEventListener("change", onTicketFormOwnerChange);
  });

  updateTicketFormOwnerLabel();
}

let lastTicketFormOwnerSignature = "";

function populateTicketFormOwnersIfNeeded(tickets = getValidTickets()) {
  const signature = [...new Set([
    ...getVisibleOwnerNames(),
    ...tickets.flatMap((ticket) => getTicketAssignees(ticket)).filter(isOwnerVisibleToCurrentUser)
  ])].sort().join("|");
  if (signature === lastTicketFormOwnerSignature) return;
  lastTicketFormOwnerSignature = signature;
  populateTicketFormOwners(tickets);
}

function clearTicketFormOwners() {
  if (!ticketFormOwnerPanel) return;
  ticketFormOwnerPanel.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.checked = false;
  });
  updateTicketFormOwnerLabel();
}

function applyDefaultTicketFormOwner() {
  if (!ticketFormOwnerPanel) return;
  populateTicketFormOwnersIfNeeded();
  if (getNewTicketOwners().length) return;
  const user = Auth.currentUser();
  const candidates = [cleanText(user?.name), cleanText(user?.username)]
    .filter(Boolean)
    .map((value) => value.toLowerCase());
  if (!candidates.length) return;
  const inputs = [...ticketFormOwnerPanel.querySelectorAll("input[type='checkbox']")];
  const match = inputs.find((input) => candidates.includes(String(input.value).trim().toLowerCase()));
  if (!match) return;
  match.checked = true;
  updateTicketFormOwnerLabel();
}

const DAILY_SAP_TYPE = "Daily - SAP";
let surajCreateDefaultsActive = false;
let ticketCreateTypeTouched = false;
let ticketCreateMilestoneTouched = false;

function ownersIncludeSuraj(owners = getNewTicketOwners()) {
  return owners.some((owner) => String(owner || "").trim().toLowerCase() === "suraj");
}

function resetSurajTicketCreateTracking() {
  surajCreateDefaultsActive = false;
  ticketCreateTypeTouched = false;
  ticketCreateMilestoneTouched = false;
  resetTicketCreateRaisedByTracking();
}

function applySurajTicketCreateDefaults({ force = false } = {}) {
  if (!form) return;
  const hasSuraj = ownersIncludeSuraj();
  if (!hasSuraj) {
    surajCreateDefaultsActive = false;
    return;
  }

  // Apply when Suraj is newly selected, or when the create modal opens fresh with Suraj.
  const shouldApply = force || !surajCreateDefaultsActive;
  if (!shouldApply) return;

  if (force || !ticketCreateTypeTouched) {
    // Do not override Type when creating under Project SAP/Infra (Daily - SAP / Daily - Infra).
    const parentDrivenType = defaultChildTypeFromParentType(resolveCreateFormParentTicket()?.Type);
    if (!parentDrivenType) {
      const typeField = form.elements.Type;
      if (typeField) {
        const option = [...typeField.options].find((entry) => entry.value === DAILY_SAP_TYPE || entry.textContent === DAILY_SAP_TYPE);
        typeField.value = option ? option.value : DAILY_SAP_TYPE;
      }
    }
  }
  if (force || !ticketCreateMilestoneTouched) {
    const milestoneField = form.elements.Milestone;
    if (milestoneField) {
      milestoneField.value = getTodayDateValue();
      // Do not mark touched — Suraj default should still yield if the user picks another date.
    }
  }
  surajCreateDefaultsActive = true;
}

function onTicketFormOwnerChange() {
  updateTicketFormOwnerLabel();
  applySurajTicketCreateDefaults();
  syncJuniorCompletionNote("create", {
    Assignees: formatAssignees(getNewTicketOwners()),
    Owner: primaryOwnerFromAssignees(getNewTicketOwners()),
    Status: form?.elements?.Status?.value
  });
}

function initTicketFormOwnerSelect() {
  if (!ticketFormOwnerPanel || !ticketFormOwnerTrigger) return;

  populateTicketFormOwners();

  ticketFormOwnerTrigger.addEventListener("click", (event) => {
    event.stopPropagation();
    const willOpen = ticketFormOwnerPanel.hidden;
    closeMultiFilterPanels(willOpen ? ticketFormOwnerPanel : null);
    ticketFormOwnerPanel.hidden = !willOpen;
    ticketFormOwnerTrigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
  });

  ticketFormOwnerPanel.addEventListener("click", (event) => event.stopPropagation());
}

function closeMultiFilterPanels(exceptPanel = null) {
  allMultiFilters().forEach(({ panel, trigger }) => {
    if (panel === exceptPanel) return;
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    trigger.closest(".filter-pill, .filters-mega-item")?.classList.remove("is-open");
    clearFilterPanelFixedPosition(panel);
  });
  if (ticketFormOwnerPanel && ticketFormOwnerPanel !== exceptPanel) {
    ticketFormOwnerPanel.hidden = true;
    ticketFormOwnerTrigger?.setAttribute("aria-expanded", "false");
  }
  if (ticketEditOwnerPanel && ticketEditOwnerPanel !== exceptPanel) {
    ticketEditOwnerPanel.hidden = true;
    ticketEditOwnerTrigger?.setAttribute("aria-expanded", "false");
  }
}

let ticketFilterRestoreState = null;

function populateMultiFilter(panel, trigger, values, defaultLabel, labelFormatter = null, staticOptions = null, onChange = null, extraOptions = null) {
  const selected = new Set(getMultiFilterValues(panel));
  const restoreValues = ticketFilterRestoreState?.get(panel);
  if (Array.isArray(restoreValues)) {
    restoreValues.forEach((value) => {
      const text = cleanText(value);
      if (text) selected.add(text);
    });
  }
  const selectedLower = new Set([...selected].map((value) => String(value).toLowerCase()));
  let sortedOptions = staticOptions?.length
    ? staticOptions
    : labelFormatter === formatPriorityLabel
    ? ["80", "20"].filter((value) => values.some((entry) => normalizePriority(entry) === value))
    : [...new Set([
        ...(Array.isArray(extraOptions) ? extraOptions : []),
        ...values.filter(Boolean)
      ])].sort((a, b) => String(a).localeCompare(String(b)));

  // Keep saved-view selections even if they are temporarily absent from the dataset.
  if (Array.isArray(restoreValues)) {
    restoreValues.forEach((value) => {
      const text = cleanText(value);
      if (!text) return;
      const exists = sortedOptions.some((entry) => String(entry) === text
        || String(entry).toLowerCase() === text.toLowerCase());
      if (!exists) sortedOptions = [...sortedOptions, text];
    });
  }

  panel.innerHTML = sortedOptions.map((value) => {
    const checked = selected.has(value) || selectedLower.has(String(value).toLowerCase());
    return `
    <label class="multi-select-option">
      <input type="checkbox" value="${escapeHtml(value)}" ${checked ? "checked" : ""}>
      <span>${escapeHtml(labelFormatter ? labelFormatter(value) : value)}</span>
    </label>`;
  }).join("");

  panel.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.addEventListener("change", () => {
      withPreservedPortalScroll(() => {
        updateMultiFilterLabel(trigger, panel, defaultLabel, labelFormatter);
        syncTicketFilterPillStates();
        if (typeof onChange === "function") onChange();
        else renderTickets();
      });
    });
  });

  updateMultiFilterLabel(trigger, panel, defaultLabel, labelFormatter);
  panel.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  clearFilterPanelFixedPosition(panel);
}

function populatePresentationTypeFilter() {
  const initial = loadStoredPresentationTypes();
  presentationMultiFilters.forEach((filter) => {
    if (!filter.panel || !filter.trigger) return;
    populateMultiFilter(
      filter.panel,
      filter.trigger,
      [],
      filter.defaultLabel,
      filter.labelFormatter || null,
      filter.staticOptions || null,
      filter.onChange || null
    );
    // First paint / hard refresh: SAP + Infra checked, MOM unchecked (unless user opted in).
    setMultiFilterValues(filter.panel, initial);
    selectedPresentationTypes = sanitizePresentationTypeSelection(initial);
    if (!selectedPresentationTypes.length) {
      setMultiFilterValues(filter.panel, DEFAULT_PRESENTATION_TYPES);
      selectedPresentationTypes = DEFAULT_PRESENTATION_TYPES.slice();
    }
    updatePresentationTypeFilterLabel();
    persistPresentationTypes(selectedPresentationTypes);
  });
}

function ticketMatchesSelectedTypes(ticket, typeValues) {
  if (!typeValues?.length) return true;
  const ticketType = String(ticket?.Type || "").trim().toLowerCase();
  return typeValues.some((selected) => {
    const key = String(selected || "").trim().toLowerCase();
    // Convenience alias: exact SAP / Infra only (not Daily - *).
    if (key === "project") return isExactProjectType(ticket?.Type);
    return key === ticketType;
  });
}

function populateFilterOptions(tickets) {
  ticketMultiFilters.forEach((filter) => {
    if (!filter.panel || !filter.trigger) return;
    const values = tickets.flatMap((ticket) => {
      const raw = filter.getValues(ticket);
      return Array.isArray(raw) ? raw : [raw];
    });
    populateMultiFilter(
      filter.panel,
      filter.trigger,
      filter.caseInsensitive ? uniqueCaseInsensitive(values) : values,
      filter.defaultLabel,
      filter.labelFormatter || null,
      filter.staticOptions || null,
      null,
      filter.extraOptions || null
    );
  });
}

function populateProjectFilterOptions(tickets) {
  const projectTickets = getProjectTickets(tickets);
  projectMultiFilters.forEach((filter) => {
    if (!filter.panel || !filter.trigger) return;
    populateMultiFilter(
      filter.panel,
      filter.trigger,
      projectTickets.flatMap((ticket) => {
        const raw = filter.getValues(ticket);
        return Array.isArray(raw) ? raw : [raw];
      }),
      filter.defaultLabel,
      filter.labelFormatter || null,
      filter.staticOptions || null
    );
  });
}

let lastFilterTicketSignature = "";
let lastProjectFilterTicketSignature = "";

function populateFilterOptionsIfNeeded(tickets) {
  const signature = computeTicketsDataSignature(tickets);
  if (signature !== lastFilterTicketSignature) {
    lastFilterTicketSignature = signature;
    populateFilterOptions(tickets);
  }

  const projectTickets = getProjectTickets(tickets);
  const projectSignature = computeTicketsDataSignature(projectTickets);
  if (projectSignature !== lastProjectFilterTicketSignature) {
    lastProjectFilterTicketSignature = projectSignature;
    populateProjectFilterOptions(tickets);
  }
}

function ticketSearchHaystack(ticket) {
  return [
    ticket.Task,
    ticket.Remarks,
    ticket["Raised By"],
    formatTicketAssignees(ticket),
    ticket.Type,
    ticket.Status,
    getTicketCompany(ticket)
  ].join(" ").toLowerCase();
}

function expandFilteredTicketsWithSubtaskFamily(filteredTickets, sourceTickets) {
  const filtered = Array.isArray(filteredTickets) ? filteredTickets : [];
  const source = Array.isArray(sourceTickets) ? sourceTickets : [];
  if (!filtered.length || !source.length) return filtered;

  const keyOf = (ticket) => Number(ticket.sheetRow) || ticketIdentityKey(ticket);
  const included = new Map();
  filtered.forEach((ticket) => included.set(keyOf(ticket), ticket));

  const byRow = new Map();
  source.forEach((ticket) => {
    const row = Number(ticket.sheetRow);
    if (row) byRow.set(row, ticket);
  });

  // Parents that matched filters themselves — keep their children visible.
  const matchedParentRows = new Set();
  filtered.forEach((ticket) => {
    if (isSubtaskTicket(ticket)) return;
    const row = Number(ticket.sheetRow);
    if (row) matchedParentRows.add(row);
  });

  source.forEach((ticket) => {
    if (!isSubtaskTicket(ticket)) return;
    const parentRow = Number(ticket.parentSheetRow);
    if (!matchedParentRows.has(parentRow)) return;
    included.set(keyOf(ticket), ticket);
  });

  // Subtasks that matched — keep their parent visible for context.
  filtered.forEach((ticket) => {
    if (!isSubtaskTicket(ticket)) return;
    const parentRow = Number(ticket.parentSheetRow);
    const parent = byRow.get(parentRow);
    if (!parent || isSubtaskTicket(parent)) return;
    included.set(keyOf(parent), parent);
  });

  // Preserve filteredTickets order (e.g. after sort). Do not fall back to source
  // order — that would pull Daily SAP/Infra subtasks into type clusters away from parents.
  const childrenByParent = new Map();
  included.forEach((ticket) => {
    if (!isSubtaskTicket(ticket)) return;
    const parentRow = Number(ticket.parentSheetRow);
    if (!parentRow || !included.has(parentRow)) return;
    if (!childrenByParent.has(parentRow)) childrenByParent.set(parentRow, []);
    childrenByParent.get(parentRow).push(ticket);
  });

  const result = [];
  const placed = new Set();

  const pushTicket = (ticket) => {
    if (!ticket) return;
    const key = keyOf(ticket);
    if (placed.has(key) || !included.has(key)) return;
    result.push(included.get(key));
    placed.add(key);
  };

  const pushFamily = (parentTicket) => {
    pushTicket(parentTicket);
    const parentRow = Number(parentTicket?.sheetRow);
    if (!parentRow) return;
    (childrenByParent.get(parentRow) || []).forEach((child) => pushTicket(child));
  };

  filtered.forEach((ticket) => {
    const key = keyOf(ticket);
    if (placed.has(key)) return;

    if (isSubtaskTicket(ticket)) {
      const parentRow = Number(ticket.parentSheetRow);
      const parent = included.get(parentRow) || byRow.get(parentRow);
      if (parent && included.has(keyOf(parent)) && !isSubtaskTicket(parent)) {
        pushFamily(parent);
        return;
      }
      pushTicket(ticket);
      return;
    }

    pushFamily(included.get(key) || ticket);
  });

  included.forEach((ticket) => {
    if (placed.has(keyOf(ticket))) return;
    if (isSubtaskTicket(ticket)) {
      const parent = included.get(Number(ticket.parentSheetRow));
      if (parent && !isSubtaskTicket(parent) && !placed.has(keyOf(parent))) {
        pushFamily(parent);
        return;
      }
    }
    pushTicket(ticket);
  });

  return result;
}

/** When the search query changes, expand parents that have children in the result once. Later toggles are honored. */
function autoExpandParentsForNewSearch(searchQuery, tickets, scope = "tickets") {
  const query = cleanText(searchQuery).toLowerCase();
  const previous = scope === "projects" ? lastProjectSearchQueryForExpand : lastTicketSearchQueryForExpand;
  if (!query) {
    if (scope === "projects") lastProjectSearchQueryForExpand = "";
    else lastTicketSearchQueryForExpand = "";
    return;
  }
  if (query === previous) return;
  if (scope === "projects") lastProjectSearchQueryForExpand = query;
  else lastTicketSearchQueryForExpand = query;

  const parentRowsWithChildren = new Set();
  const parentsWithMatchedCompletedChild = new Set();
  tickets.forEach((ticket) => {
    if (!isSubtaskTicket(ticket)) return;
    const parentRow = Number(ticket.parentSheetRow);
    if (!parentRow) return;
    parentRowsWithChildren.add(parentRow);
    if (isTicketCompleted(ticket) && ticketSearchHaystack(ticket).includes(query)) {
      parentsWithMatchedCompletedChild.add(parentRow);
    }
  });
  parentRowsWithChildren.forEach((parentRow) => {
    setSubtaskParentCollapsed(parentRow, false, scope);
    if (parentsWithMatchedCompletedChild.has(parentRow)) {
      setSessionShowCompletedSubtasks(parentRow, true, scope);
    }
  });
}

function applyTicketFilters(tickets) {
  const search = cleanText(ticketSearchFilter.value).toLowerCase();
  const statusValues = getMultiFilterValues(ticketStatusFilterPanel);
  const ownerValues = getMultiFilterValues(ticketOwnerFilterPanel);
  const typeValues = getMultiFilterValues(ticketTypeFilterPanel);
  const companyValues = ticketCompanyFilterPanel
    ? getMultiFilterValues(ticketCompanyFilterPanel)
    : [];
  const priorityValues = getMultiFilterValues(ticketPriorityFilterPanel);
  const bhanuValues = getMultiFilterValues(ticketBhanuFilterPanel);
  const raisedByValues = ticketRaisedByFilterPanel
    ? getMultiFilterValues(ticketRaisedByFilterPanel).map((value) => cleanText(value).toLowerCase())
    : [];

  const outsideHoursOnly = isTicketOutsideHoursFilterOn();
  const completedDateOnly = isTicketCompletedDateFilterOn();
  const focusOnly = isMyFocusModeOn();
  const filtered = tickets.filter((ticket) => {
    if (focusOnly && !isMyFocusTicket(ticket)) return false;
    if (outsideHoursOnly && !completionOutsideOffice(ticket)) return false;
    if (completedDateOnly && !isTicketCompletedInActiveDateFilter(ticket)) return false;
    if (!ticketMatchesSelectedStatuses(ticket, statusValues)) return false;
    if (!ticketMatchesOwnerFilter(ticket, ownerValues)) return false;
    if (!ticketMatchesSelectedTypes(ticket, typeValues)) return false;
    if (!ticketMatchesSelectedCompanies(ticket, companyValues)) return false;
    if (priorityValues.length && !priorityValues.includes(ticket.Priority)) return false;
    if (bhanuValues.length && !bhanuValues.includes(getTicketOriginalOwnerValue(ticket))) return false;
    if (raisedByValues.length && !raisedByValues.includes(getTicketRaisedByValue(ticket).toLowerCase())) return false;
    if (!search) return true;
    return ticketSearchHaystack(ticket).includes(search);
  });

  // Outside-hours mode stays on completed clock times / explicit marks only.
  // Do not pull in open parents or in-hours siblings just to keep a family together.
  if (outsideHoursOnly) return filtered;
  // Completed-date modes stay on matching completed rows only (no family expansion).
  if (completedDateOnly) return filtered;
  // Focus Mode lists only starred tickets; do not pull in unstarred parents or siblings.
  if (focusOnly) return filtered;
  // Keep parent↔subtask families together across type/owner filters, then re-enforce
  // Status so unchecked values (e.g. Completed) never reappear as siblings/children.
  return enforceSelectedStatuses(
    expandFilteredTicketsWithSubtaskFamily(filtered, tickets),
    statusValues
  );
}

function applyProjectFilters(tickets) {
  const search = cleanText(projectSearchFilter?.value).toLowerCase();
  const statusValues = getMultiFilterValues(projectStatusFilterPanel);
  const ownerValues = getMultiFilterValues(projectOwnerFilterPanel);
  const raisedByValues = getMultiFilterValues(projectRaisedByFilterPanel);
  const typeValues = getMultiFilterValues(projectTypeFilterPanel);
  const companyValues = projectCompanyFilterPanel
    ? getMultiFilterValues(projectCompanyFilterPanel)
    : [];
  const priorityValues = getMultiFilterValues(projectPriorityFilterPanel);

  const filtered = tickets.filter((ticket) => {
    if (!ticketMatchesSelectedStatuses(ticket, statusValues)) return false;
    if (!ticketMatchesOwnerFilter(ticket, ownerValues)) return false;
    if (raisedByValues.length && !raisedByValues.includes(ticket["Raised By"])) return false;
    if (typeValues.length) {
      const selectedTypes = typeValues.map((value) => String(value).trim().toLowerCase());
      if (!selectedTypes.includes(String(ticket.Type || "").trim().toLowerCase())) return false;
    }
    if (!ticketMatchesSelectedCompanies(ticket, companyValues)) return false;
    if (priorityValues.length && !priorityValues.includes(ticket.Priority)) return false;
    if (!search) return true;
    return ticketSearchHaystack(ticket).includes(search);
  });

  // Keep parent↔subtask families together, then re-enforce Status (no unchecked statuses).
  return enforceSelectedStatuses(
    expandFilteredTicketsWithSubtaskFamily(filtered, tickets),
    statusValues
  );
}

function setProjectSortFilter(sortKey = DEFAULT_TICKET_SORT) {
  if (!projectSortFilter) return;
  const option = projectSortFilter.querySelector(`option[value="${CSS.escape(sortKey)}"]`);
  if (!option) return;
  projectSortFilter.value = sortKey;
  projectSortFilter.querySelectorAll("option").forEach((entry) => {
    entry.toggleAttribute("selected", entry.value === sortKey);
  });
  projectSortFilter.selectedIndex = option.index;
}

function resetProjectFilters() {
  if (projectSearchFilter) projectSearchFilter.value = "";
  projectMultiFilters.forEach(({ panel, trigger, defaultLabel, labelFormatter }) => {
    if (!panel || !trigger) return;
    panel.querySelectorAll("input[type='checkbox']").forEach((input) => {
      input.checked = false;
    });
    updateMultiFilterLabel(trigger, panel, defaultLabel, labelFormatter || null);
  });
  setProjectSortFilter(CLEARED_TICKET_SORT);
  closeMultiFilterPanels();
}

function setTicketSortFilter(sortKey = DEFAULT_TICKET_SORT) {
  if (!ticketSortFilter) return;
  const option = ticketSortFilter.querySelector(`option[value="${CSS.escape(sortKey)}"]`);
  if (!option) return;
  ticketSortFilter.value = sortKey;
  ticketSortFilter.querySelectorAll("option").forEach((entry) => {
    entry.toggleAttribute("selected", entry.value === sortKey);
  });
  ticketSortFilter.selectedIndex = option.index;
  syncTicketFilterPillStates();
}

function resetTicketFilters() {
  if (ticketSearchFilter) ticketSearchFilter.value = "";
  ticketMultiFilters.forEach(({ panel, trigger, defaultLabel, labelFormatter }) => {
    panel.querySelectorAll("input[type='checkbox']").forEach((input) => {
      input.checked = false;
    });
    updateMultiFilterLabel(trigger, panel, defaultLabel, labelFormatter || null);
  });
  setTicketSortFilter(CLEARED_TICKET_SORT);
  setTicketOutsideHoursFilter(false);
  closeMultiFilterPanels();
  syncTicketFilterPillStates();
  const savedSelect = document.querySelector("#ticketSavedViewSelect");
  if (savedSelect) savedSelect.value = "";
  updateTicketSavedViewButtons();
}

const TICKET_SAVED_VIEWS_PREFIX = "tarmal-ticket-saved-views:";

function ticketSavedViewsStorageKey() {
  const user = typeof Auth !== "undefined" ? Auth.currentUser?.() : null;
  const key = cleanText(user?.email || user?.username || user?.name || user?.id).toLowerCase();
  return key ? `${TICKET_SAVED_VIEWS_PREFIX}${key}` : `${TICKET_SAVED_VIEWS_PREFIX}anonymous`;
}

function readTicketSavedViews() {
  try {
    const raw = localStorage.getItem(ticketSavedViewsStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((entry) => entry && cleanText(entry.name)) : [];
  } catch {
    return [];
  }
}

function writeTicketSavedViews(views) {
  try {
    localStorage.setItem(ticketSavedViewsStorageKey(), JSON.stringify(views));
  } catch (error) {
    console.warn("Could not save ticket filter views.", error);
  }
}

function captureTicketFilterSnapshot() {
  return {
    search: ticketSearchFilter?.value || "",
    sort: ticketSortFilter?.value || DEFAULT_TICKET_SORT,
    status: getMultiFilterValues(ticketStatusFilterPanel),
    owner: getMultiFilterValues(ticketOwnerFilterPanel),
    type: getMultiFilterValues(ticketTypeFilterPanel),
    company: getMultiFilterValues(ticketCompanyFilterPanel),
    priority: getMultiFilterValues(ticketPriorityFilterPanel),
    originalOwner: getMultiFilterValues(ticketBhanuFilterPanel),
    raisedBy: getMultiFilterValues(ticketRaisedByFilterPanel)
  };
}

function applyTicketFilterSnapshot(snapshot = {}) {
  if (!snapshot || typeof snapshot !== "object") return;
  if (ticketSearchFilter) ticketSearchFilter.value = String(snapshot.search || "");
  setTicketSortFilter(snapshot.sort || DEFAULT_TICKET_SORT);

  ticketFilterRestoreState = new Map([
    [ticketStatusFilterPanel, snapshot.status || []],
    [ticketOwnerFilterPanel, snapshot.owner || []],
    [ticketTypeFilterPanel, snapshot.type || []],
    [ticketCompanyFilterPanel, snapshot.company || []],
    [ticketPriorityFilterPanel, snapshot.priority || []],
    [ticketBhanuFilterPanel, snapshot.originalOwner || []],
    [ticketRaisedByFilterPanel, snapshot.raisedBy || []]
  ]);
  try {
    populateFilterOptions(getValidTickets());
  } finally {
    ticketFilterRestoreState = null;
  }

  syncTicketFilterPillStates();

  const hasAdvanced = (snapshot.originalOwner || []).length > 0
    || (snapshot.raisedBy || []).length > 0
    || (snapshot.company || []).length > 0;
  if (hasAdvanced) setTicketAdvancedFiltersOpen(true);
}

const TICKET_SAVED_VIEW_CLEAR_VALUE = "__clear__";

function renderTicketSavedViewsSelect(selectedName = "") {
  const select = document.querySelector("#ticketSavedViewSelect");
  if (!select) return;
  const views = readTicketSavedViews();
  const rawSelected = selectedName === undefined || selectedName === null
    ? select.value
    : selectedName;
  const current = cleanText(rawSelected) === TICKET_SAVED_VIEW_CLEAR_VALUE
    ? ""
    : cleanText(rawSelected);
  select.innerHTML = [
    `<option value="">Saved views</option>`,
    `<option value="${TICKET_SAVED_VIEW_CLEAR_VALUE}">Clear view</option>`,
    ...views.map((view) => {
      const name = cleanText(view.name);
      return `<option value="${escapeHtml(name)}"${name === current ? " selected" : ""}>${escapeHtml(name)}</option>`;
    })
  ].join("");
  if (current && !views.some((view) => cleanText(view.name) === current)) {
    select.value = "";
  } else {
    select.value = current;
  }
  updateTicketSavedViewButtons();
}

function updateTicketSavedViewButtons() {
  const select = document.querySelector("#ticketSavedViewSelect");
  const deleteBtn = document.querySelector("#ticketDeleteViewButton");
  const clearBtn = document.querySelector("#ticketClearViewButton");
  const active = Boolean(cleanText(select?.value))
    && cleanText(select?.value) !== TICKET_SAVED_VIEW_CLEAR_VALUE;
  if (deleteBtn) deleteBtn.disabled = !active;
  if (clearBtn) {
    clearBtn.disabled = !active;
    clearBtn.hidden = !active;
  }
}

function setTicketSavedViewMenuOpen(open) {
  const trigger = document.querySelector("#ticketSavedViewMenuTrigger");
  const panel = document.querySelector("#ticketSavedViewMenuPanel");
  if (!trigger || !panel) return;
  panel.hidden = !open;
  trigger.setAttribute("aria-expanded", open ? "true" : "false");
}

/** Close all ticket toolbar/row popovers except the one about to open. */
function closeTicketExclusivePopovers(except = null) {
  if (except !== "filters") closeAllFiltersMegaMenus();
  if (except !== "saved-view-menu") setTicketSavedViewMenuOpen(false);
  if (except !== "multi-filter" && typeof closeMultiFilterPanels === "function") {
    closeMultiFilterPanels();
  }
  if (except !== "overflow" && typeof closeAllOverflowMenus === "function") {
    closeAllOverflowMenus();
  }
}

function clearActiveTicketSavedView({ announce = true } = {}) {
  resetTicketFilters();
  if (typeof setMyFocusMode === "function") {
    try {
      setMyFocusMode(false, { render: false });
    } catch {
      // Focus mode may not be ready during early init.
    }
  }
  renderTicketSavedViewsSelect("");
  scheduleRenderTickets({ immediate: true });
  if (announce) setStatus("ok", "Cleared saved view");
}

function saveCurrentTicketFilterView() {
  const name = cleanText(window.prompt("Name for this filter view:"));
  if (!name) return;
  const views = readTicketSavedViews();
  const next = {
    name,
    savedAt: new Date().toISOString(),
    filters: captureTicketFilterSnapshot()
  };
  const index = views.findIndex((view) => cleanText(view.name).toLowerCase() === name.toLowerCase());
  if (index >= 0) views[index] = next;
  else views.push(next);
  views.sort((a, b) => cleanText(a.name).localeCompare(cleanText(b.name)));
  writeTicketSavedViews(views);
  renderTicketSavedViewsSelect(name);
  setStatus("ok", `Saved view “${name}”`);
}

function loadTicketSavedView(name) {
  const target = cleanText(name);
  if (!target) return;
  const view = readTicketSavedViews().find((entry) => cleanText(entry.name) === target);
  if (!view) {
    setStatus("error", "Saved view not found.");
    renderTicketSavedViewsSelect("");
    return;
  }
  applyTicketFilterSnapshot(view.filters || {});
  updateTicketSavedViewButtons();
  scheduleRenderTickets({ immediate: true });
}

function deleteTicketSavedView(name) {
  const target = cleanText(name);
  if (!target) return;
  if (!window.confirm(`Delete saved view “${target}”?`)) return;
  const views = readTicketSavedViews().filter((entry) => cleanText(entry.name) !== target);
  writeTicketSavedViews(views);
  renderTicketSavedViewsSelect("");
  setStatus("ok", `Deleted view “${target}”`);
}

function filtersHoverCapable() {
  try {
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  } catch {
    return false;
  }
}

function filtersPanelHasNestedOpen(panel) {
  if (!panel) return false;
  return [...panel.querySelectorAll(".multi-select-panel")]
    .some((entry) => entry && !entry.hidden);
}

function capturePortalScrollState() {
  const nodes = [];
  const add = (el) => {
    if (!el) return;
    nodes.push({ el, top: el.scrollTop, left: el.scrollLeft });
  };
  add(document.scrollingElement);
  add(document.querySelector(".tab-panel.active"));
  document.querySelectorAll(".table-wrap").forEach(add);
  return {
    windowX: window.scrollX,
    windowY: window.scrollY,
    nodes
  };
}

function restorePortalScrollState(state) {
  if (!state) return;
  window.scrollTo(state.windowX, state.windowY);
  state.nodes.forEach(({ el, top, left }) => {
    if (!el || !el.isConnected) return;
    el.scrollTop = top;
    el.scrollLeft = left;
  });
}

function withPreservedPortalScroll(work) {
  const state = capturePortalScrollState();
  const result = work();
  restorePortalScrollState(state);
  window.requestAnimationFrame(() => restorePortalScrollState(state));
  return result;
}

function isDesktopFilterViewport() {
  return window.innerWidth > 768;
}

function clearFilterPanelFixedPosition(panel) {
  if (!panel) return;
  panel.classList.remove("is-filter-fixed");
  panel.style.position = "";
  panel.style.top = "";
  panel.style.left = "";
  panel.style.right = "";
  panel.style.bottom = "";
  panel.style.minWidth = "";
  panel.style.maxHeight = "";
  panel.style.zIndex = "";
  panel.style.width = "";
}

function clearFiltersMegaFixedPosition(panel) {
  if (!panel) return;
  panel.style.position = "";
  panel.style.top = "";
  panel.style.left = "";
  panel.style.right = "";
  panel.style.bottom = "";
  panel.style.width = "";
  panel.style.minWidth = "";
  panel.style.maxWidth = "";
  panel.style.zIndex = "";
}

function positionFixedFilterPanel(panel, trigger) {
  if (!panel || !trigger || panel.hidden) return;
  const rect = trigger.getBoundingClientRect();
  const gap = 4;
  const viewportH = window.innerHeight;
  const viewportW = document.documentElement.clientWidth;
  panel.classList.add("is-filter-fixed");
  panel.style.position = "fixed";
  panel.style.zIndex = "1400";
  panel.style.right = "auto";
  panel.style.minWidth = `${Math.max(Math.round(rect.width), 168)}px`;
  const estimatedHeight = Math.min(panel.scrollHeight || 220, 280);
  const spaceBelow = viewportH - rect.bottom - 8;
  const openUp = spaceBelow < Math.min(estimatedHeight, 140) && rect.top > spaceBelow;
  if (openUp) {
    panel.style.top = "auto";
    panel.style.bottom = `${Math.max(8, viewportH - rect.top + gap)}px`;
    panel.style.maxHeight = `${Math.max(120, rect.top - 12)}px`;
  } else {
    panel.style.bottom = "auto";
    panel.style.top = `${rect.bottom + gap}px`;
    panel.style.maxHeight = `${Math.max(120, viewportH - rect.bottom - 12)}px`;
  }
  const panelWidth = Math.max(panel.getBoundingClientRect().width, rect.width, 168);
  let left = rect.left;
  if (left + panelWidth > viewportW - 8) left = Math.max(8, viewportW - panelWidth - 8);
  panel.style.left = `${Math.max(8, left)}px`;
}

function positionFiltersMegaPanel(toggle, panel) {
  if (!toggle || !panel || panel.hidden) return;
  if (!isDesktopFilterViewport()) {
    clearFiltersMegaFixedPosition(panel);
    return;
  }
  const rect = toggle.getBoundingClientRect();
  const width = Math.min(560, window.innerWidth - 24);
  panel.style.position = "fixed";
  panel.style.zIndex = "1300";
  panel.style.top = `${Math.round(rect.bottom + 8)}px`;
  panel.style.left = "auto";
  panel.style.right = `${Math.max(8, Math.round(window.innerWidth - rect.right))}px`;
  panel.style.bottom = "auto";
  panel.style.width = `${width}px`;
  panel.style.minWidth = `${Math.min(width, 520)}px`;
  panel.style.maxWidth = `${width}px`;
}

function repositionOpenFilterOverlays() {
  document.querySelectorAll(".filters-mega").forEach((panel) => {
    if (panel.hidden) return;
    const toggle = panel.closest(".ticket-filters-control")?.querySelector(".filters-trigger-btn");
    if (toggle) positionFiltersMegaPanel(toggle, panel);
  });
  allMultiFilters().forEach(({ panel, trigger }) => {
    if (!panel || panel.hidden || !trigger) return;
    if (trigger.closest(".ticket-filters, .filters-mega, .presentation-filters")) {
      positionFixedFilterPanel(panel, trigger);
    }
  });
}

function setFiltersMegaOpen(toggle, panel, open) {
  if (!panel || !toggle) return;
  withPreservedPortalScroll(() => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.classList.toggle("is-open", open);
    if (!open) {
      panel.querySelectorAll(".multi-select-panel").forEach((nested) => {
        nested.hidden = true;
        clearFilterPanelFixedPosition(nested);
      });
      panel.querySelectorAll(".multi-select-trigger").forEach((nestedTrigger) => {
        nestedTrigger.setAttribute("aria-expanded", "false");
      });
      clearFiltersMegaFixedPosition(panel);
      return;
    }
    positionFiltersMegaPanel(toggle, panel);
  });
}

function closeAllFiltersMegaMenus(exceptPanel = null) {
  document.querySelectorAll(".ticket-filters-control").forEach((control) => {
    const toggle = control.querySelector(".filters-trigger-btn");
    const panel = control.querySelector(".filters-mega, .filters-popover");
    if (!toggle || !panel || panel === exceptPanel) return;
    setFiltersMegaOpen(toggle, panel, false);
  });
}

function setTicketAdvancedFiltersOpen(open) {
  const panel = document.querySelector("#ticketAdvancedFilters");
  const toggle = document.querySelector("#toggleTicketAdvancedFilters");
  if (!open) {
    closeAllFiltersMegaMenus();
    return;
  }
  closeAllFiltersMegaMenus(panel);
  setFiltersMegaOpen(toggle, panel, true);
}

function initFiltersMegaControl(toggle) {
  const panelId = toggle?.getAttribute("aria-controls");
  const panel = panelId
    ? document.getElementById(panelId)
    : toggle?.closest(".ticket-filters-control")?.querySelector(".filters-mega, .filters-popover");
  const control = toggle?.closest(".ticket-filters-control");
  if (!toggle || !panel || !control || control.dataset.filtersMegaBound === "1") return;
  control.dataset.filtersMegaBound = "1";

  let filtersHoverTimer = null;
  const clearFiltersHoverTimer = () => {
    if (filtersHoverTimer) {
      clearTimeout(filtersHoverTimer);
      filtersHoverTimer = null;
    }
  };

  const openFromHover = () => {
    if (!panel.hidden) return;
    closeTicketExclusivePopovers("filters");
    closeAllFiltersMegaMenus(panel);
    setFiltersMegaOpen(toggle, panel, true);
  };

  const closeFromHover = () => {
    if (panel.hidden) return;
    if (filtersPanelHasNestedOpen(panel)) return;
    if (panel.contains(document.activeElement) || toggle === document.activeElement) return;
    setFiltersMegaOpen(toggle, panel, false);
  };

  control.addEventListener("pointerenter", (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
    if (!filtersHoverCapable()) return;
    clearFiltersHoverTimer();
    filtersHoverTimer = setTimeout(openFromHover, 60);
  });

  control.addEventListener("pointerleave", (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
    if (!filtersHoverCapable()) return;
    clearFiltersHoverTimer();
    filtersHoverTimer = setTimeout(closeFromHover, 160);
  });

  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    clearFiltersHoverTimer();
    if (filtersHoverCapable()) {
      if (panel.hidden) {
        closeTicketExclusivePopovers("filters");
        closeAllFiltersMegaMenus(panel);
        setFiltersMegaOpen(toggle, panel, true);
      }
      return;
    }
    const willOpen = Boolean(panel.hidden);
    if (willOpen) {
      closeTicketExclusivePopovers("filters");
      closeAllFiltersMegaMenus(panel);
    }
    setFiltersMegaOpen(toggle, panel, willOpen);
  });

  panel.addEventListener("mousedown", (event) => event.stopPropagation());
  panel.addEventListener("click", (event) => event.stopPropagation());
  panel.addEventListener("pointerdown", (event) => event.stopPropagation());

  document.addEventListener("click", (event) => {
    if (panel.hidden) return;
    const target = event.target;
    if (control.contains(target) || panel.contains(target)) return;
    if (target?.closest?.(".multi-select-panel, .multi-select")) return;
    setFiltersMegaOpen(toggle, panel, false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      setFiltersMegaOpen(toggle, panel, false);
      toggle.focus();
    }
  });
}

function initAllFiltersMegaMenus() {
  document.querySelectorAll(".filters-trigger-btn[aria-controls]").forEach((toggle) => {
    initFiltersMegaControl(toggle);
  });
}

function isDefaultFilterValue(value) {
  const text = String(value || "").trim();
  return !text || text === "all" || text === "All";
}

function syncFiltersMegaItemStates(root = document) {
  root.querySelectorAll(".filters-mega-item").forEach((item) => {
    const select = item.querySelector("select");
    const date = item.querySelector("input[type='date']");
    const checkbox = item.querySelector("input[type='checkbox']");
    const period = item.querySelector("[data-period]");
    let active = item.classList.contains("is-active");
    if (select) active = !isDefaultFilterValue(select.value);
    else if (date) active = Boolean(String(date.value || "").trim());
    else if (checkbox) active = Boolean(checkbox.checked);
    else if (period) {
      const chips = [...item.querySelectorAll("[data-period]")];
      const activeChip = chips.find((chip) => chip.classList.contains("is-active"));
      const periodId = activeChip?.dataset.period || "";
      const defaultPeriod = item.closest("#presentationAdvancedFilters") ? "all" : "today";
      active = Boolean(periodId) && periodId !== defaultPeriod;
      if (item.querySelector("#presentationCustomRange:not([hidden])")) active = true;
    }
    item.classList.toggle("is-active", active);
  });
}

function syncSelectFilterPillStates(root = document) {
  root.querySelectorAll(".ticket-filters--modern .filter-pill, .performance-filter-pills .filter-pill").forEach((pill) => {
    const select = pill.querySelector("select");
    if (!select) return;
    pill.classList.toggle("is-active", !isDefaultFilterValue(select.value));
  });
  root.querySelectorAll(".ticket-filters--modern .filter-search-modern").forEach((wrap) => {
    const input = wrap.querySelector("input[type='search'], input:not([type])");
    if (!input) return;
    wrap.classList.toggle("is-active", Boolean(String(input.value || "").trim()));
  });
  syncFiltersMegaItemStates(root);
}

function initFilterOverlayStability() {
  if (document.documentElement.dataset.filterOverlayStabilityBound === "1") return;
  document.documentElement.dataset.filterOverlayStabilityBound = "1";
  const restoreAfterFilterPointer = (event) => {
    if (!event.target?.closest?.(".ticket-filters, .filters-mega, .multi-select-panel, .presentation-filters")) return;
    const state = capturePortalScrollState();
    window.requestAnimationFrame(() => restorePortalScrollState(state));
  };
  document.addEventListener("pointerdown", restoreAfterFilterPointer, true);
  document.addEventListener("focusin", restoreAfterFilterPointer, true);
  window.addEventListener("resize", repositionOpenFilterOverlays);
  window.addEventListener("scroll", repositionOpenFilterOverlays, true);
}

function initTicketFilterChrome() {
  initAllFiltersMegaMenus();
  initFilterOverlayStability();
  syncSelectFilterPillStates();

  ticketSearchFilter?.addEventListener("input", () => syncTicketFilterPillStates());
  ticketSortFilter?.addEventListener("change", () => syncTicketFilterPillStates());

  const savedSelect = document.querySelector("#ticketSavedViewSelect");
  const saveBtn = document.querySelector("#ticketSaveViewButton");
  const clearBtn = document.querySelector("#ticketClearViewButton");
  const deleteBtn = document.querySelector("#ticketDeleteViewButton");
  const viewMenuTrigger = document.querySelector("#ticketSavedViewMenuTrigger");
  const viewMenuPanel = document.querySelector("#ticketSavedViewMenuPanel");
  const viewMenu = viewMenuTrigger?.closest(".filter-view-menu");

  savedSelect?.addEventListener("pointerdown", () => {
    closeTicketExclusivePopovers("saved-view-select");
  });
  savedSelect?.addEventListener("change", () => {
    const value = cleanText(savedSelect.value);
    if (!value || value === TICKET_SAVED_VIEW_CLEAR_VALUE) {
      clearActiveTicketSavedView();
      return;
    }
    loadTicketSavedView(value);
    updateTicketSavedViewButtons();
  });
  viewMenuTrigger?.addEventListener("click", (event) => {
    event.stopPropagation();
    const willOpen = Boolean(viewMenuPanel?.hidden);
    if (willOpen) closeTicketExclusivePopovers("saved-view-menu");
    setTicketSavedViewMenuOpen(willOpen);
  });
  document.addEventListener("click", (event) => {
    if (!viewMenuPanel || viewMenuPanel.hidden) return;
    if (viewMenu?.contains(event.target)) return;
    setTicketSavedViewMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && viewMenuPanel && !viewMenuPanel.hidden) {
      setTicketSavedViewMenuOpen(false);
      viewMenuTrigger?.focus();
    }
  });
  saveBtn?.addEventListener("click", () => {
    saveCurrentTicketFilterView();
    setTicketSavedViewMenuOpen(false);
  });
  clearBtn?.addEventListener("click", () => {
    clearActiveTicketSavedView();
    setTicketSavedViewMenuOpen(false);
  });
  deleteBtn?.addEventListener("click", () => {
    deleteTicketSavedView(savedSelect?.value || "");
    setTicketSavedViewMenuOpen(false);
  });

  renderTicketSavedViewsSelect();
  syncTicketFilterPillStates();
}

function alignMultiFilterPanel(panel) {
  panel.classList.remove("is-align-end");
  const panelRect = panel.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  if (panelRect.right <= viewportWidth - 8) return;
  const anchorRect = panel.parentElement.getBoundingClientRect();
  if (anchorRect.right - panelRect.width >= 8) panel.classList.add("is-align-end");
}

function toggleMultiFilterPanel(panel, trigger, { forceOpen = null } = {}) {
  if (!panel || !trigger) return;
  const willOpen = forceOpen == null ? panel.hidden : Boolean(forceOpen);
  withPreservedPortalScroll(() => {
    if (willOpen) {
      // Owner/Type/etc. live inside #ticketAdvancedFilters — keep that pane open.
      const nestedInFilters = Boolean(
        trigger.closest(".filters-mega, #ticketAdvancedFilters")
        || panel.closest(".filters-mega, #ticketAdvancedFilters")
      );
      closeTicketExclusivePopovers(nestedInFilters ? "filters" : "multi-filter");
    }
    closeMultiFilterPanels(willOpen ? panel : null);
    panel.hidden = !willOpen;
    if (willOpen) {
      if (trigger.closest(".ticket-filters, .filters-mega, .presentation-filters")) {
        positionFixedFilterPanel(panel, trigger);
      } else {
        alignMultiFilterPanel(panel);
      }
    } else {
      clearFilterPanelFixedPosition(panel);
    }
    trigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
    const pill = trigger.closest(".filter-pill, .filters-mega-item");
    pill?.classList.toggle("is-open", willOpen);
  });
}

function initMultiFilterControls() {
  allMultiFilters().forEach(({ panel, trigger }) => {
    const onToggleClick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleMultiFilterPanel(panel, trigger);
    };

    trigger.addEventListener("click", onToggleClick);

    // Whole pill is clickable — caret sits in pill padding (pointer-events:none),
    // so clicks on label/chevron never hit the trigger button otherwise.
    const pill = trigger.closest(".filter-pill, .filters-mega-item");
    if (pill && pill.dataset.multiFilterPillBound !== "1") {
      pill.dataset.multiFilterPillBound = "1";
      pill.addEventListener("click", (event) => {
        if (event.target.closest(".multi-select-panel")) return;
        if (event.target.closest(".multi-select-trigger")) return;
        if (event.target.closest("a, input, select, textarea, button")) return;
        onToggleClick(event);
      });
    }

    panel.addEventListener("mousedown", (event) => event.stopPropagation());
    panel.addEventListener("click", (event) => event.stopPropagation());
    panel.addEventListener("pointerdown", (event) => event.stopPropagation());
  });

  document.addEventListener("click", (event) => {
    if (event.target?.closest?.(".multi-select-panel, .multi-select-trigger, .filter-pill:has(.multi-select-trigger[aria-expanded='true'])")) {
      return;
    }
    closeMultiFilterPanels();
  });
  closeMultiFilterPanels();
}

function formatDate(value) {
  if (isPlaceholderDate(value)) return "";
  if (!value) return "";
  const canonical = canonicalizeTicketDate(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(canonical)) {
    const [year, month, day] = canonical.split("-");
    return `${Number(day)}/${Number(month)}/${year}`;
  }
  const text = String(value);
  if (text.includes("/")) return text;
  return text;
}

function statusClass(status) {
  const value = String(status || "").trim().toLowerCase();
  if (value === "completed" || value === "complete" || value === "done") return "status-completed";
  if (value === "partial complete" || value === "partial" || value === "partially complete") return "status-partial";
  if (value === "in progress" || value === "progress" || value === "ongoing") return "status-progress";
  if (value === "pending approval") return "status-approval";
  if (value === "not started" || value === "not started " || value === "pending") return "status-pending";
  if (value === "blocked" || value === "on hold" || value === "hold") return "status-blocked";
  return "status-other";
}

function kanbanColumnId(status) {
  const cls = statusClass(status);
  if (cls === "status-partial") return "progress";
  return cls.replace("status-", "");
}

function applyKanbanFilters(tickets) {
  const search = cleanText(kanbanSearchFilter?.value).toLowerCase();
  const owner = cleanText(kanbanOwnerFilter?.value);
  const priority = normalizePriority(kanbanPriorityFilter?.value);
  const showCompleted = Boolean(kanbanShowCompleted?.checked);

  const filtered = tickets.filter((ticket) => {
    if (!showCompleted && kanbanColumnId(ticket.Status) === "completed") return false;
    if (owner && !ticketHasAssignee(ticket, owner)) return false;
    if (priority && normalizePriority(ticket.Priority) !== priority) return false;
    if (!search) return true;
    return ticketSearchHaystack(ticket).includes(search);
  });

  return search ? expandFilteredTicketsWithSubtaskFamily(filtered, tickets) : filtered;
}

let lastKanbanOwnerSignature = "";

function populateKanbanOwnerFilter(tickets) {
  if (!kanbanOwnerFilter) return;

  const owners = [...new Set(tickets.flatMap((ticket) => getTicketAssignees(ticket)).filter(Boolean))].sort((a, b) =>
    String(a).localeCompare(String(b))
  );
  const signature = owners.join("|");
  if (signature === lastKanbanOwnerSignature) return;

  lastKanbanOwnerSignature = signature;
  const selected = kanbanOwnerFilter.value;
  kanbanOwnerFilter.innerHTML = [
    '<option value="">All owners</option>',
    ...owners.map((owner) => `<option value="${escapeHtml(owner)}">${escapeHtml(owner)}</option>`)
  ].join("");
  kanbanOwnerFilter.value = owners.includes(selected) ? selected : "";
}

function sortKanbanTickets(tickets) {
  return tickets.slice().sort((a, b) => {
    const priorityDiff = Number(normalizePriority(b.Priority)) - Number(normalizePriority(a.Priority));
    if (priorityDiff) return priorityDiff;
    return ticketRecentTimestamp(b) - ticketRecentTimestamp(a);
  });
}

function renderKanbanCard(ticket) {
  const priorityClass = normalizePriority(ticket.Priority) === "80" ? "high" : "low";
  const screenshots = getTicketScreenshots(ticket);
  const remarksHtml = getTicketRemarksRichHtml(ticket);
  const localOnly = ticketHasLocalScreenshotsOnly(ticket);
  const previewCount = screenshots.length || ticketAttachmentLabelCount(ticket);

  return `
    <article class="kanban-card ${statusClass(ticket.Status)}">
      <div class="kanban-card-head">
        <span class="priority-pill priority-${priorityClass}">${escapeHtml(formatPriorityLabel(ticket.Priority))}</span>
        ${ticket.Type ? `<span class="kanban-card-type">${escapeHtml(ticket.Type)}</span>` : ""}
        ${isRecurringTemplateTicket(ticket) ? `<span class="recurring-badge" title="${escapeHtml(formatRecurrenceLabel(ticket.Recurrence))}">Recurring</span>` : ""}
      </div>
      <h3 class="kanban-card-title">${escapeHtml(ticket.Task)}</h3>
      <div class="kanban-card-meta">
        <span class="owner-chip">
          <span class="owner-avatar">${escapeHtml(ownerInitials(ticket.Owner))}</span>
          ${escapeHtml(formatTicketAssignees(ticket) || "No owner")}
        </span>
        ${ticket["Start date"] ? `<span class="kanban-card-date">${escapeHtml(formatDate(ticket["Start date"]))}</span>` : ""}
      </div>
      ${ticket["Raised By"] ? `<p class="kanban-card-requester">Raised by ${escapeHtml(ticket["Raised By"])}</p>` : ""}
      ${previewCount ? `
        <button
          class="kanban-screenshot-btn screenshot-preview-btn"
          type="button"
          data-sheet-row="${ticket.sheetRow}"
          data-screenshot-index="0"
        >Preview${previewCount > 1 ? ` (${previewCount})` : ""}</button>
      ` : ""}
      ${remarksHtml ? `<p class="kanban-card-remarks">${remarksHtml}</p>` : ""}
    </article>
  `;
}

let lastKanbanBoardSignature = "";

function computeKanbanBoardSignature(filteredTickets, totalCount) {
  const showCompleted = kanbanShowCompleted?.checked ? "1" : "0";
  const search = cleanText(kanbanSearchFilter?.value);
  const owner = cleanText(kanbanOwnerFilter?.value);
  const priority = cleanText(kanbanPriorityFilter?.value);
  let body = `${showCompleted}|${search}|${owner}|${priority}|${totalCount}|${filteredTickets.length}`;
  for (let i = 0; i < filteredTickets.length; i += 1) {
    const ticket = filteredTickets[i];
    body += `|${ticket.sheetRow || ""}:${ticket.Status || ""}:${ticket.Priority || ""}:${ticket.Owner || ""}:${ticket.Task || ""}:${ticket["Start date"] || ""}:${String(ticket.Notes || ticket.Remarks || "").length}`;
  }
  return body;
}

function renderKanbanBoard(tickets) {
  if (!kanbanColumns) return;

  populateKanbanOwnerFilter(tickets);
  const filteredTickets = applyKanbanFilters(tickets);
  const boardSignature = computeKanbanBoardSignature(filteredTickets, tickets.length);

  if (kanbanFilterSummary) {
    kanbanFilterSummary.textContent = filteredTickets.length === tickets.length
      ? `${filteredTickets.length} task${filteredTickets.length === 1 ? "" : "s"} on board`
      : `${filteredTickets.length} of ${tickets.length} tasks shown`;
  }

  // Skip full DOM rebuild when filters/data paint the same board.
  if (boardSignature === lastKanbanBoardSignature && kanbanColumns.children.length) {
    return;
  }
  lastKanbanBoardSignature = boardSignature;

  const grouped = Object.fromEntries(KANBAN_COLUMNS.map((column) => [column.id, []]));

  filteredTickets.forEach((ticket) => {
    const columnId = kanbanColumnId(ticket.Status);
    if (grouped[columnId]) {
      grouped[columnId].push(ticket);
    } else {
      grouped.other.push(ticket);
    }
  });

  const visibleColumns = KANBAN_COLUMNS.filter((column) =>
    kanbanShowCompleted?.checked || column.id !== "completed"
  );

  kanbanColumns.innerHTML = visibleColumns
    .map((column) => {
      const columnTickets = sortKanbanTickets(grouped[column.id]);
      const cards = columnTickets.length
        ? columnTickets.map((ticket) => renderKanbanCard(ticket)).join("")
        : '<div class="kanban-empty">No tasks</div>';

      return `
        <section class="kanban-column ${column.statusClass}" aria-label="${escapeHtml(column.label)}">
          <header class="kanban-column-head">
            <h3>${escapeHtml(column.label)}</h3>
            <span class="kanban-column-count">${columnTickets.length}</span>
          </header>
          <div class="kanban-column-body">
            ${cards}
          </div>
        </section>
      `;
    })
    .join("");

  bindScreenshotPreviewButtons(kanbanColumns);
}

function shortenStatusMessageForMobile(message) {
  const text = String(message || "");
  if (/^Could not refresh tickets$/i.test(text)) return "Refresh failed";
  if (/^Could not refresh procurement$/i.test(text)) return "Procure sync failed";
  if (/^Refreshing procurement\.\.\.$/i.test(text)) return "Refreshing…";
  if (/^Procurement refreshed$/i.test(text)) return "Procure updated";
  if (/^Using cached tickets$/i.test(text)) return "Cached tickets";
  if (/^Refreshing tickets\.\.\.$/i.test(text)) return "Refreshing…";
  if (/^Ready to sync$/i.test(text)) return "Ready";
  if (/^Loaded (\d+) tickets$/i.test(text)) return text.replace(/^Loaded (\d+) tickets$/i, "$1 tickets");
  if (/^Auto-refreshed at /i.test(text)) return "Updated";
  if (/^Synced$/i.test(text)) return "Synced";
  return text;
}

function setStatus(kind, message) {
  const display = isMobileNavLayout() ? shortenStatusMessageForMobile(message) : message;
  const dotClass = `status-dot ${kind || ""}`.trim();
  if (statusDot) statusDot.className = dotClass;
  if (syncText) syncText.textContent = display;
  if (syncCard) syncCard.title = message || "";
  if (topbarExpandStatusDot) topbarExpandStatusDot.className = dotClass;
  if (topbarExpandSyncText) topbarExpandSyncText.textContent = display;
  if (topbarExpandStatus) topbarExpandStatus.title = message || "";
}

function setActiveTab(tabName, options = {}) {
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabName);
  });

  tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === tabName);
  });

  if (activeTabLabel) {
    activeTabLabel.textContent = TAB_LABELS[tabName] || tabName;
  }
  const pageTitle = TAB_LABELS[tabName] || tabName;
  if (topbarPageTitle) topbarPageTitle.textContent = pageTitle;
  if (topbarExpandPageTitle) topbarExpandPageTitle.textContent = pageTitle;

  // Keep global low-stock banner in sync after tab changes (not tab-gated).
  if (typeof updateGlobalConsumableLowStockWarning === "function") {
    updateGlobalConsumableLowStockWarning();
  } else if (typeof syncConsumablesLowStockHeader === "function") {
    syncConsumablesLowStockHeader();
  }

  if (options.skipRender) return;

  // Paint only the newly visible panel from cache — avoid rebuilding every table.
  if (tabName === "dashboard" || tabName === "tickets" || tabName === "projects") {
    renderTickets({ activeOnly: true, forcePanel: tabName });
  } else if (tabName === "presentation") {
    renderPresentationView();
  } else if (tabName === "performance" || tabName === "kanban") {
    secondaryPanelsRenderToken += 1;
    renderSecondaryTicketPanels(getValidTickets());
  }

  if (tabName !== "presentation") {
    setPresentMode(false);
  }
}

function refreshLowStockCompactBanners() {
  if (typeof window.syncLowStockCompactBanners !== "function") return;
  try {
    const hasLow = typeof canViewConsumables === "function"
      && typeof Consumables !== "undefined"
      && canViewConsumables()
      && Consumables.lowStockItems().length > 0;
    window.syncLowStockCompactBanners(hasLow);
  } catch {
    window.syncLowStockCompactBanners(document.body.classList.contains("consumables-low-stock"));
  }
}

function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle("sidebar-collapsed", collapsed);
  document.body.classList.toggle("chrome-collapsed", collapsed);
  localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? "1" : "0");
  localStorage.setItem(CHROME_COLLAPSED_KEY, collapsed ? "1" : "0");
  toggleSidebarButton?.setAttribute("aria-expanded", collapsed ? "false" : "true");
  syncMobileNavBackdrop(collapsed);
  // Full header tile hides with sidebar-collapsed — swap alert to section/strip.
  refreshLowStockCompactBanners();
}

function setTopbarCollapsed(collapsed, { persist = true } = {}) {
  const apply = Boolean(collapsed) && isMobileNavLayout();
  document.body.classList.toggle("topbar-collapsed", apply);
  if (topbarExpandBar) {
    topbarExpandBar.hidden = !apply;
  }
  collapseTopbarButton?.setAttribute("aria-expanded", apply ? "false" : "true");
  expandTopbarButton?.setAttribute("aria-expanded", apply ? "false" : "true");
  if (persist) {
    localStorage.setItem(TOPBAR_COLLAPSED_KEY, collapsed ? "1" : "0");
  }
  refreshLowStockCompactBanners();
}

function setPerformanceFiltersCollapsed(collapsed) {
  document.body.classList.toggle("performance-filters-collapsed", collapsed);
  localStorage.setItem(PERFORMANCE_FILTERS_COLLAPSED_KEY, collapsed ? "1" : "0");
  togglePerformanceFiltersButton?.setAttribute("aria-expanded", collapsed ? "false" : "true");
  if (expandPerformanceFiltersButton) {
    expandPerformanceFiltersButton.hidden = !collapsed;
  }
}

function setChromeCollapsed(collapsed) {
  setSidebarCollapsed(collapsed);
}

function setToolbarCollapsed(panel, collapsed) {
  if (!panel) return;
  panel.classList.toggle("is-collapsed", collapsed);
  const key = panel.dataset.toolbarKey || panel.id;
  localStorage.setItem(`${TOOLBAR_COLLAPSED_PREFIX}${key}`, collapsed ? "1" : "0");
  refreshLowStockCompactBanners();
}

const MOBILE_NAV_MQ = window.matchMedia("(max-width: 900px)");
const mobileNavBackdrop = document.querySelector("#mobileNavBackdrop");

function isMobileNavLayout() {
  return MOBILE_NAV_MQ.matches;
}

function syncMobileNavBackdrop(collapsed) {
  if (!mobileNavBackdrop) return;
  const show = isMobileNavLayout() && !collapsed;
  mobileNavBackdrop.hidden = !show;
  mobileNavBackdrop.setAttribute("aria-hidden", show ? "false" : "true");
}

function initChromeCollapse() {
  const collapsed = localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1"
    || localStorage.getItem(CHROME_COLLAPSED_KEY) === "1";

  // Phones/tablets: start with the drawer closed so content isn't squeezed.
  setSidebarCollapsed(isMobileNavLayout() ? true : collapsed);

  toggleSidebarButton?.addEventListener("click", () => {
    setSidebarCollapsed(true);
  });

  const openMobileSidebar = () => {
    setSidebarCollapsed(false);
  };
  expandSidebarButton?.addEventListener("click", openMobileSidebar);
  expandSidebarButtonCompact?.addEventListener("click", openMobileSidebar);

  mobileNavBackdrop?.addEventListener("click", () => {
    setSidebarCollapsed(true);
  });

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (isMobileNavLayout()) setSidebarCollapsed(true);
    });
  });

  const onViewportChange = () => {
    if (isMobileNavLayout()) {
      setSidebarCollapsed(true);
    } else {
      const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1"
        || localStorage.getItem(CHROME_COLLAPSED_KEY) === "1";
      setSidebarCollapsed(stored);
    }
    syncTopbarCollapseForViewport();
  };

  if (typeof MOBILE_NAV_MQ.addEventListener === "function") {
    MOBILE_NAV_MQ.addEventListener("change", onViewportChange);
  } else if (typeof MOBILE_NAV_MQ.addListener === "function") {
    MOBILE_NAV_MQ.addListener(onViewportChange);
  }
}

function getStoredTopbarCollapsedPreference() {
  const stored = localStorage.getItem(TOPBAR_COLLAPSED_KEY);
  // First mobile visit (and legacy unset): default collapsed to free content space.
  if (stored === null || stored === "") return true;
  return stored === "1";
}

function syncTopbarCollapseForViewport() {
  if (!isMobileNavLayout()) {
    setTopbarCollapsed(false, { persist: false });
    return;
  }
  setTopbarCollapsed(getStoredTopbarCollapsedPreference(), { persist: false });
}

function initTopbarCollapse() {
  syncTopbarCollapseForViewport();

  collapseTopbarButton?.addEventListener("click", () => {
    setTopbarCollapsed(true);
  });

  expandTopbarButton?.addEventListener("click", () => {
    setTopbarCollapsed(false);
  });
}

function initPerformanceFilterSidebar() {
  // Filters now use the Tickets hover mega-menu; keep the toolbar expanded.
  setPerformanceFiltersCollapsed(false);

  togglePerformanceFiltersButton?.addEventListener("click", () => {
    setPerformanceFiltersCollapsed(true);
  });

  expandPerformanceFiltersButton?.addEventListener("click", () => {
    setPerformanceFiltersCollapsed(false);
  });
}

function initToolbarCollapse() {
  document.querySelectorAll(".board-toolbar-panel").forEach((panel) => {
    const key = panel.dataset.toolbarKey || panel.id;
    const stored = localStorage.getItem(`${TOOLBAR_COLLAPSED_PREFIX}${key}`);
    const collapsed = stored === null
      ? DEFAULT_COLLAPSED_TOOLBARS.has(key)
      : stored === "1";
    setToolbarCollapsed(panel, collapsed);

    panel.querySelectorAll(".toolbar-collapse-btn").forEach((btn) => {
      btn.addEventListener("click", () => setToolbarCollapsed(panel, true));
    });

    panel.querySelectorAll(".toolbar-expand-btn").forEach((btn) => {
      btn.addEventListener("click", () => setToolbarCollapsed(panel, false));
    });
  });
}

function setPresentationHeroCollapsed(collapsed, { persist = true } = {}) {
  const on = Boolean(collapsed);
  presentationHero?.classList.toggle("is-collapsed", on);
  presentationBoard?.classList.toggle("presentation-hero-collapsed", on);
  if (togglePresentationHeroButton) {
    togglePresentationHeroButton.setAttribute("aria-expanded", on ? "false" : "true");
    const mobile = isPresentationMobileLayout();
    togglePresentationHeroButton.textContent = on
      ? "Show filters"
      : (mobile ? "Hide" : "Hide filters");
  }
  if (persist) {
    localStorage.setItem(PRESENTATION_HERO_COLLAPSED_KEY, on ? "1" : "0");
  }
}

const PRESENTATION_HERO_MQ = window.matchMedia("(max-width: 768px)");

function isPresentationMobileLayout() {
  return PRESENTATION_HERO_MQ.matches;
}

function getStoredPresentationHeroCollapsedPreference() {
  const stored = localStorage.getItem(PRESENTATION_HERO_COLLAPSED_KEY);
  // Phones: default collapsed so the Kanban fills the screen immediately.
  if (isPresentationMobileLayout()) {
    if (stored === null) return true;
    return stored === "1";
  }
  if (stored === null) return false;
  return stored === "1";
}

function syncPresentationHeroForViewport() {
  if (document.body.classList.contains("present-mode")) {
    // Keep Type/Time filters on the present top row unless the user hid them.
    return;
  }
  setPresentationHeroCollapsed(getStoredPresentationHeroCollapsedPreference(), { persist: false });
}

function initPresentationHeroCollapse() {
  if (!presentationHero || !togglePresentationHeroButton) return;
  syncPresentationHeroForViewport();
  togglePresentationHeroButton.addEventListener("click", () => {
    setPresentationHeroCollapsed(!presentationHero.classList.contains("is-collapsed"));
  });
  const onViewportChange = () => syncPresentationHeroForViewport();
  if (typeof PRESENTATION_HERO_MQ.addEventListener === "function") {
    PRESENTATION_HERO_MQ.addEventListener("change", onViewportChange);
  } else if (typeof PRESENTATION_HERO_MQ.addListener === "function") {
    PRESENTATION_HERO_MQ.addListener(onViewportChange);
  }
}

function getFullscreenElement() {
  return document.fullscreenElement
    || document.webkitFullscreenElement
    || document.msFullscreenElement
    || null;
}

function requestAppFullscreen(target = document.documentElement) {
  const request = target.requestFullscreen
    || target.webkitRequestFullscreen
    || target.webkitRequestFullScreen
    || target.msRequestFullscreen;
  if (!request) return Promise.resolve(false);
  try {
    return Promise.resolve(request.call(target)).then(() => true).catch(() => false);
  } catch (_error) {
    return Promise.resolve(false);
  }
}

function exitAppFullscreen() {
  if (!getFullscreenElement()) return Promise.resolve();
  const exit = document.exitFullscreen
    || document.webkitExitFullscreen
    || document.webkitCancelFullScreen
    || document.msExitFullscreen;
  if (!exit) return Promise.resolve();
  try {
    return Promise.resolve(exit.call(document)).catch(() => {});
  } catch (_error) {
    return Promise.resolve();
  }
}

function countBy(tickets, key) {
  return tickets.reduce((summary, ticket) => {
    const label = cleanText(ticket[key]) || "Blank";
    summary[label] = (summary[label] || 0) + 1;
    return summary;
  }, {});
}

function ownerInitials(name) {
  return String(name || "?")
    .split(/[\s/]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";
}

function statusChartColor(status) {
  const cls = statusClass(status);
  if (cls === "status-completed") return "#22c55e";
  if (cls === "status-approval") return "#ea580c";
  if (cls === "status-progress") return "#eab308";
  if (cls === "status-partial") return "#2563eb";
  if (cls === "status-pending") return "#ef4444";
  if (cls === "status-blocked") return "#a855f7";
  return "#94a3b8";
}

const PERF_TYPE_COLORS = ["#2563eb", "#0891b2", "#7c3aed", "#d97706", "#059669", "#db2777", "#64748b"];

function priorityChartColor(priority) {
  const value = normalizePriority(priority);
  if (value === "80") return "#dc2626";
  if (value === "50") return "#d97706";
  if (value === "20") return "#16a34a";
  return "#64748b";
}

function buildPerfDonutSvg(segments, centerLabel = "", centerValue = null) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  if (!total) return "";

  const size = 168;
  const stroke = 24;
  const radius = (size - stroke) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const rings = segments.map((segment) => {
    const length = (segment.value / total) * circumference;
    const circle = `
      <circle
        cx="${center}"
        cy="${center}"
        r="${radius}"
        fill="none"
        stroke="${segment.color}"
        stroke-width="${stroke}"
        stroke-linecap="butt"
        stroke-dasharray="${length} ${Math.max(circumference - length, 0)}"
        stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${center} ${center})"
      ></circle>`;
    offset += length;
    return circle;
  }).join("");

  const valueText = centerValue == null ? String(total) : String(centerValue);

  return `
    <svg class="perf-donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-hidden="true">
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="${stroke}"></circle>
      ${rings}
      <text x="${center}" y="${center - 4}" text-anchor="middle" class="perf-donut-total">${escapeHtml(valueText)}</text>
      <text x="${center}" y="${center + 14}" text-anchor="middle" class="perf-donut-label">${escapeHtml(centerLabel || "Total")}</text>
    </svg>
  `;
}

function renderPerfDonutChart(target, summary, options = {}) {
  if (!target) return;

  const entries = Object.entries(summary || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  if (!entries.length) {
    target.innerHTML = `<div class="breakdown-empty">${escapeHtml(options.emptyMessage || "No data available")}</div>`;
    return;
  }

  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  const colorFn = options.colorFn || ((label) => statusChartColor(label));
  const segments = entries.map(([label, value]) => ({
    label,
    value,
    color: colorFn(label)
  }));

  const legend = segments.map((segment) => {
    const pct = total ? Math.round((segment.value / total) * 100) : 0;
    return `
      <div class="perf-chart-legend-item">
        <span class="perf-chart-swatch" style="background:${segment.color}"></span>
        <span class="perf-chart-legend-label">${escapeHtml(segment.label || "Blank")}</span>
        <span class="perf-chart-legend-meta"><strong>${segment.value}</strong><span>${pct}%</span></span>
      </div>
    `;
  }).join("");

  target.innerHTML = `
    <div class="perf-donut-layout">
      ${buildPerfDonutSvg(segments, options.centerLabel || "Tasks", options.centerValue)}
      <div class="perf-chart-legend">${legend}</div>
    </div>
  `;
}

function dashboardStatusColor(status) {
  const cls = statusClass(status);
  if (cls === "status-completed") return "#22c55e";
  if (cls === "status-progress") return "#0ea5e9";
  if (cls === "status-partial") return "#2563eb";
  if (cls === "status-pending") return "#eab308";
  if (cls === "status-blocked") return "#ef4444";
  if (cls === "status-approval") return "#ea580c";
  return "#94a3b8";
}

function ticketTrendDate(ticket) {
  return parseTicketDate(ticket.createdOn)
    || parseTicketDate(ticket["Start date"])
    || parseTicketDate(ticket.Milestone)
    || parseTicketDate(ticket["End date"])
    || parseTicketDate(ticket.lastUpdated);
}

function startOfDayMs(date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

function buildMetricSeries(tickets, matcher, days = 14) {
  const today = startOfTodayDate();
  const buckets = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);
    const key = startOfDayMs(day);
    buckets.push({ key, count: 0 });
  }
  const index = new Map(buckets.map((bucket, idx) => [bucket.key, idx]));
  tickets.forEach((ticket) => {
    if (matcher && !matcher(ticket)) return;
    const date = ticketTrendDate(ticket);
    if (!date) return;
    const idx = index.get(startOfDayMs(date));
    if (idx == null) return;
    buckets[idx].count += 1;
  });
  return buckets.map((bucket) => bucket.count);
}

function formatMetricDelta(current, previous) {
  if (!previous && !current) {
    return { text: "0%", tone: "is-flat" };
  }
  if (!previous) {
    return { text: "↑ 100%", tone: "is-up" };
  }
  const change = Math.round(((current - previous) / previous) * 100);
  if (change > 0) return { text: `↑ ${change}%`, tone: "is-up" };
  if (change < 0) return { text: `↓ ${Math.abs(change)}%`, tone: "is-down" };
  return { text: "0%", tone: "is-flat" };
}

function renderMetricDelta(el, current, previous) {
  if (!el) return;
  const delta = formatMetricDelta(current, previous);
  el.textContent = delta.text;
  el.classList.remove("is-up", "is-down", "is-flat");
  el.classList.add(delta.tone);
}

function renderSparkline(svg, series, stroke) {
  if (!svg) return;
  const values = Array.isArray(series) && series.length ? series.slice() : [0, 0];
  const width = 120;
  const height = 36;
  const max = Math.max.apply(null, values.concat([1]));
  const min = Math.min.apply(null, values);
  const range = Math.max(max - min, 1);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((value, index) => {
    const x = Math.round(index * step * 100) / 100;
    const y = Math.round((height - ((value - min) / range) * (height - 6) - 3) * 100) / 100;
    return `${x},${y}`;
  }).join(" ");
  svg.innerHTML = `<path d="M${points.replace(/ /g, " L")}" stroke="${stroke || "currentColor"}"></path>`;
}

function renderDashboardMetricTrends(tickets) {
  const seriesTotal = buildMetricSeries(tickets, null, 14);
  const seriesProgress = buildMetricSeries(tickets, (ticket) => ticket.Status === "In progress", 14);
  const seriesPending = buildMetricSeries(tickets, (ticket) => ticket.Status === "Not started", 14);
  const seriesCompleted = buildMetricSeries(tickets, (ticket) => statusClass(ticket.Status) === "status-completed", 14);

  renderSparkline(totalSparkline, seriesTotal, "#0284c7");
  renderSparkline(progressSparkline, seriesProgress, "#16a34a");
  renderSparkline(pendingSparkline, seriesPending, "#ea580c");
  renderSparkline(completedSparkline, seriesCompleted, "#6366f1");

  const sum = (arr) => arr.reduce((acc, value) => acc + value, 0);
  const recent = (arr) => sum(arr.slice(-7));
  const prior = (arr) => sum(arr.slice(0, Math.max(arr.length - 7, 0)));

  renderMetricDelta(totalDelta, recent(seriesTotal), prior(seriesTotal));
  renderMetricDelta(progressDelta, recent(seriesProgress), prior(seriesProgress));
  renderMetricDelta(pendingDelta, recent(seriesPending), prior(seriesPending));
  renderMetricDelta(completedDelta, recent(seriesCompleted), prior(seriesCompleted));
}

function renderDashboardStatusBreakdown(tickets) {
  if (!statusList) return;
  const summary = countBy(tickets, "Status");
  const completed = tickets.filter((ticket) => statusClass(ticket.Status) === "status-completed").length;
  const completion = tickets.length ? Math.round((completed / tickets.length) * 100) : 0;

  renderPerfDonutChart(statusList, summary, {
    centerLabel: "On Track",
    centerValue: `${completion}%`,
    emptyMessage: "No ticket data available",
    colorFn: dashboardStatusColor
  });

  if (!dashboardOnTrack) return;
  if (!tickets.length) {
    dashboardOnTrack.hidden = true;
    return;
  }
  dashboardOnTrack.hidden = false;
  dashboardOnTrack.classList.toggle("is-warn", completion < 70);
  if (dashboardOnTrackMsg) {
    dashboardOnTrackMsg.textContent = completion >= 70
      ? "Your tasks are on track!"
      : "Workload needs attention — clear blocked and not-started items.";
  }
}

function renderPerfBarChart(target, summary, options = {}) {
  if (!target) return;

  const entries = Object.entries(summary || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, options.maxBars || 8);

  if (!entries.length) {
    target.innerHTML = `<div class="breakdown-empty">${escapeHtml(options.emptyMessage || "No data available")}</div>`;
    return;
  }

  const max = Math.max(...entries.map(([, count]) => count), 1);
  const colorFn = options.colorFn || ((label, index) => PERF_TYPE_COLORS[index % PERF_TYPE_COLORS.length]);

  target.innerHTML = `
    <div class="perf-bar-chart">
      ${entries.map(([label, count], index) => {
        const pct = Math.round((count / max) * 100);
        const width = Math.max(pct, count ? 4 : 0);
        const color = colorFn(label, index);
        return `
          <div class="perf-bar-row">
            <div class="perf-bar-head">
              <span class="perf-bar-label">${escapeHtml(label || "Blank")}</span>
              <span class="perf-bar-value">${count}</span>
            </div>
            <div class="perf-bar-track" aria-hidden="true">
              <div class="perf-bar-fill" style="width:${width}%;background:${color}"></div>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderPerfTeamWorkloadChart(target, owners, tickets, emptyMessage = "No employee ticket data available") {
  if (!target) return;

  const rows = owners
    .map((owner) => computeOwnerPerformance(tickets, owner))
    .sort((a, b) => b.assigned - a.assigned || b.completionRate - a.completionRate);

  if (!rows.length) {
    target.innerHTML = `<div class="breakdown-empty">${escapeHtml(emptyMessage)}</div>`;
    return;
  }

  const max = Math.max(...rows.map((row) => row.assigned), 1);
  const legend = `
    <div class="perf-team-legend">
      <span><i style="background:#22c55e"></i>Completed</span>
      <span><i style="background:#eab308"></i>In Progress</span>
      <span><i style="background:#ef4444"></i>Not Started</span>
      <span><i style="background:#a855f7"></i>Blocked</span>
    </div>
  `;

  const bars = rows.map((row) => {
    const open = Math.max(row.assigned - row.completed, 0);
    const segments = [
      { value: row.completed, color: "#22c55e", label: "Completed" },
      { value: row.inProgress, color: "#eab308", label: "In Progress" },
      { value: row.pending, color: "#ef4444", label: "Not Started" },
      { value: row.blocked, color: "#a855f7", label: "Blocked" }
    ].filter((segment) => segment.value > 0);

    const widthPct = Math.max(Math.round((row.assigned / max) * 100), row.assigned ? 6 : 0);
    const segmentHtml = segments.map((segment) => {
      const segmentWidth = row.assigned ? (segment.value / row.assigned) * 100 : 0;
      return `<span class="perf-team-segment" style="width:${segmentWidth}%;background:${segment.color}" title="${segment.label}: ${segment.value}"></span>`;
    }).join("");

    return `
      <button class="perf-team-row" type="button" data-owner="${escapeHtml(row.owner)}" title="Filter by ${escapeHtml(row.owner)}">
        <div class="perf-team-row-head">
          <span class="owner-chip"><span class="owner-avatar">${escapeHtml(ownerInitials(row.owner))}</span>${escapeHtml(row.owner)}</span>
          <span class="perf-team-metrics">
            <strong>${row.assigned}</strong> tasks
            <span class="perf-rate-pill ${row.completionRate >= 80 ? "perf-rate-good" : "perf-rate-low"}">${row.completionRate}%</span>
          </span>
        </div>
        <div class="perf-team-track" style="width:${widthPct}%">${segmentHtml}</div>
        <div class="perf-team-foot">
          <span>${row.completed} done</span>
          <span>${open} open</span>
          <span>${row.overdue} overdue</span>
          <span>${row.highPriority} high</span>
        </div>
      </button>
    `;
  }).join("");

  target.innerHTML = `${legend}<div class="perf-team-chart">${bars}</div>`;

  target.querySelectorAll(".perf-team-row").forEach((button) => {
    button.addEventListener("click", () => {
      if (!performanceOwnerFilter) return;
      performanceOwnerFilter.value = button.dataset.owner || "";
      renderTickets();
    });
  });
}

function countByPriorityLabel(tickets) {
  const summary = {};
  tickets.forEach((ticket) => {
    const label = formatPriorityLabel(ticket.Priority) || "Unset";
    summary[label] = (summary[label] || 0) + 1;
  });
  return summary;
}

function renderBreakdownList(target, summary, total, variant = "status", emptyMessage = "No data available") {
  if (!target) return;

  const items = Object.entries(summary || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  if (!items.length) {
    target.innerHTML = `<div class="breakdown-empty">${escapeHtml(emptyMessage)}</div>`;
    return;
  }

  target.innerHTML = items
    .map(([label, count]) => {
      const pct = total ? Math.round((count / total) * 100) : 0;
      const labelHtml = variant === "owner"
        ? `<span class="owner-chip"><span class="owner-avatar">${escapeHtml(ownerInitials(label))}</span>${escapeHtml(label)}</span>`
        : `<span class="status-pill ${statusClass(label)}">${escapeHtml(label)}</span>`;

      return `
        <div class="breakdown-item">
          <div class="breakdown-head">
            ${labelHtml}
            <div class="breakdown-counts">
        <strong>${count}</strong>
              <span>${pct}%</span>
      </div>
          </div>
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill ${variant === "owner" ? "progress-owner" : statusClass(label)}" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function getEffectiveMilestone(ticket) {
  return sanitizeDateField(ticket?.Milestone);
}

function isMilestoneToday(ticket) {
  return isSameCalendarDay(getEffectiveMilestone(ticket));
}

function showsMilestoneTodayHighlight(ticket) {
  return isMilestoneToday(ticket) && isOpenTicket(ticket) && statusClass(ticket?.Status) !== "status-blocked";
}

function isTicketCompleted(ticket) {
  return statusClass(ticket?.Status) === "status-completed";
}

const OFFICE_START_MINUTES = 8 * 60;
const OFFICE_END_MINUTES = 17 * 60 + 30;

function normalizeOutsideHoursFlag(value) {
  const text = cleanText(value).toLowerCase();
  if (!text) return "";
  if (text === "yes" || text === "y" || text === "true" || text === "1") return "Yes";
  return "";
}

function isOutsideHoursMarked(ticket) {
  return Boolean(normalizeOutsideHoursFlag(ticket?.["Outside Hours"] || ticket?.outsideHours));
}

function userHasFullAdminRights(user = Auth.currentUser()) {
  if (!user || typeof Auth === "undefined") return false;
  if (Auth.isBuiltInAdmin(user) || Auth.isAdminUser(user) || Auth.isAdminLevelUser(user)) {
    return true;
  }
  if (Auth.hasPermission?.("manageUsers") || Auth.hasRight?.("manageUsers")) {
    return true;
  }
  const rights = user.rights || Auth.findStoredUser?.(user)?.rights || {};
  if (rights.manageUsers) return true;
  // Same effective rights as Admin (every Admin right granted).
  const required = Auth.allRights?.() || {};
  const keys = Object.keys(required);
  if (!keys.length) return false;
  return keys.every((key) => Boolean(rights[key]));
}

function canMarkOutsideOfficeHours(user = Auth.currentUser()) {
  if (!user) return false;
  if (userHasFullAdminRights(user)) return true;
  const name = cleanText(user.name || user.username).toLowerCase();
  const email = cleanText(user.email).toLowerCase();
  if (name === "suraj" || name.startsWith("suraj ")) return true;
  if (email === "sap@tarmalsteel.com" || email.startsWith("suraj")) return true;
  return false;
}

function completionTimestampHasTime(value) {
  // Groups: 1=year 2=month 3=day 4=hh 5=mm 6=ss — midnight (00:00:00) means date-only.
  // Clock is groups 4/5/6 only — never month/day (2/3).
  const match = cleanText(value).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return false;
  const hh = Number(match[4]);
  const mm = Number(match[5]);
  const ss = Number(match[6] || 0);
  return !(hh === 0 && mm === 0 && ss === 0);
}

function completionClockMinutes(value) {
  const match = cleanText(value).match(/[T ](\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function localIsoDateTime(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function forceClosedOnOutsideOffice(value = localIsoDateTime()) {
  const match = cleanText(value).match(/^(\d{4}-\d{2}-\d{2})/);
  const datePart = match ? match[1] : localIsoDateTime().slice(0, 10);
  return `${datePart}T18:00:00`;
}

/**
 * Hard rule: Completed date portion = End Date when End Date is set.
 * Keep the existing clock when present; otherwise stamp local time on that End Date.
 * Milestone is never used for completion stamps.
 */
function syncClosedOnDateFromEndDate(closedOn, endDate) {
  const endKey = toInputDateValue(endDate) || "";
  if (!endKey) return cleanText(closedOn);
  const stamp = cleanText(closedOn);
  const timeMatch = stamp.match(/[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (timeMatch) {
    const hh = timeMatch[1];
    const mm = timeMatch[2];
    const ss = timeMatch[3] || "00";
    return `${endKey}T${hh}:${mm}:${ss}`;
  }
  return `${endKey}T${localIsoDateTime().slice(11)}`;
}

/**
 * Effective completion stamp for display/filters.
 * For Completed tickets with End Date: closedOn date is replaced by End Date; time kept from closedOn.
 */
function deriveEffectiveCompletionStamp(ticket) {
  const raw = cleanText(ticket?.closedOn || ticket?.["Closed On"] || "");
  if (!isTicketCompleted(ticket)) return raw;
  const endDate = ticket?.["End date"];
  if (!toInputDateValue(endDate)) return raw;
  return syncClosedOnDateFromEndDate(raw, endDate);
}

function formatCompletionStamp(value) {
  const match = cleanText(value).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!match) return cleanText(value);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${Number(match[3])} ${months[Number(match[2]) - 1]} ${match[1]}, ${match[4]}:${match[5]}`;
}

/** Keep an existing completion time. Stamp local time only when status becomes Completed. */
function stampTicketCompletion(ticket, previousTicket = null) {
  const next = { ...ticket };
  const marked = normalizeOutsideHoursFlag(next["Outside Hours"] || next.outsideHours
    || previousTicket?.["Outside Hours"]);
  if (!isTicketCompleted(next)) {
    // Keep the mark through Pending Approval so it is not lost before manager approve.
    if (isPendingApprovalStatus(next.Status)) {
      next["Outside Hours"] = marked;
      return next;
    }
    next["Outside Hours"] = "";
    next.closedOn = "";
    return next;
  }
  next["Outside Hours"] = marked;
  // Prefer existing clock from previous/current closedOn; date always comes from End Date below.
  if (previousTicket && isTicketCompleted(previousTicket) && completionTimestampHasTime(previousTicket.closedOn)) {
    next.closedOn = previousTicket.closedOn;
  } else if (!completionTimestampHasTime(next.closedOn)) {
    next.closedOn = localIsoDateTime();
  }
  // Hard rule: End Date owns the closedOn calendar day (Completed column / completed-* filters).
  // Already-Completed edits that change End Date retarget the stamp date and keep time.
  next.closedOn = syncClosedOnDateFromEndDate(next.closedOn, next["End date"]);
  // Retroactive mark: work done after hours, ticket saved during office hours.
  if (isOutsideHoursMarked(next)) {
    const minutes = completionClockMinutes(next.closedOn);
    if (minutes == null || (minutes >= OFFICE_START_MINUTES && minutes < OFFICE_END_MINUTES)) {
      next.closedOn = forceClosedOnOutsideOffice(next.closedOn);
    }
  }
  return next;
}

function mergedClosedOn(local, remote, preservePendingEdits, pendingFields) {
  const pendingStatus = Boolean(preservePendingEdits && pendingFields?.includes("Status") && local?.Status);
  const status = pendingStatus ? local.Status : (remote?.Status || local?.Status || "");
  if (!isTicketCompleted({ Status: status })) return "";
  const remoteRaw = cleanText(remote?.closedOn || remote?.["Closed On"]);
  const localRaw = cleanText(local?.closedOn || local?.["Closed On"]);
  const remoteStamp = completionTimestampHasTime(remoteRaw) ? remoteRaw : "";
  const localStamp = completionTimestampHasTime(localRaw) ? localRaw : "";
  // Prefer a real clock stamp; otherwise keep any closedOn (incl. date-only / lite-gap)
  // so edit + outside-hours detection still see the audit value after a lite poll.
  if (pendingStatus && (localStamp || localRaw)) return localStamp || localRaw;
  return remoteStamp || localStamp || remoteRaw || localRaw;
}

function completionOutsideOffice(ticket) {
  if (!isTicketCompleted(ticket)) return "";
  if (isOutsideHoursMarked(ticket)) return "marked";
  const closedOn = ticket?.closedOn || ticket?.["Closed On"] || "";
  if (!completionTimestampHasTime(closedOn)) return "";
  const minutes = completionClockMinutes(closedOn);
  if (minutes == null) return "";
  if (minutes < OFFICE_START_MINUTES) return "before";
  if (minutes >= OFFICE_END_MINUTES) return "after";
  return "";
}

function isTicketOutsideHoursFilterOn() {
  return ticketSortFilter?.value === "outside-hours";
}

const COMPLETED_DATE_SORT_KEYS = new Set([
  "completed-today",
  "completed-yesterday",
  "completed-this-week",
  "completed-last-week"
]);

function isTicketCompletedTodayFilterOn() {
  return ticketSortFilter?.value === "completed-today";
}

function isTicketCompletedDateFilterOn() {
  return COMPLETED_DATE_SORT_KEYS.has(ticketSortFilter?.value || "");
}

/** Local calendar Monday 00:00 for the week containing `date` (Mon–Sun weeks). */
function getLocalMondayStart(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diffToMonday);
  return start;
}

/** Inclusive YYYY-MM-DD range for completed-* sort keys; null if not a completed-date sort. */
function getCompletedDateFilterRange(sortKey = ticketSortFilter?.value) {
  const today = startOfTodayDate();
  if (sortKey === "completed-today") {
    const key = formatLocalDateValue(today);
    return { startKey: key, endKey: key, phrase: "today" };
  }
  if (sortKey === "completed-yesterday") {
    const yesterday = startOfTodayDate();
    yesterday.setDate(yesterday.getDate() - 1);
    const key = formatLocalDateValue(yesterday);
    return { startKey: key, endKey: key, phrase: "yesterday" };
  }
  if (sortKey === "completed-this-week") {
    const monday = getLocalMondayStart(today);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return {
      startKey: formatLocalDateValue(monday),
      endKey: formatLocalDateValue(sunday),
      phrase: "this week"
    };
  }
  if (sortKey === "completed-last-week") {
    const monday = getLocalMondayStart(today);
    monday.setDate(monday.getDate() - 7);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return {
      startKey: formatLocalDateValue(monday),
      endKey: formatLocalDateValue(sunday),
      phrase: "last week"
    };
  }
  return null;
}

/** Completion calendar day: End Date when present on Completed tickets, else closedOn. */
function ticketCompletionDateKey(ticket) {
  const effective = deriveEffectiveCompletionStamp(ticket);
  const closedKey = toInputDateValue(effective);
  if (closedKey) return closedKey;
  return toInputDateValue(ticket?.["End date"] || "") || canonicalizeTicketDate(ticket?.["End date"] || "") || "";
}

function ticketCompletionSortKey(ticket) {
  const effective = deriveEffectiveCompletionStamp(ticket);
  if (effective) return effective;
  return cleanText(ticket?.["End date"]) || "";
}

function isTicketCompletedInDateRange(ticket, range) {
  if (!range || !isTicketCompleted(ticket)) return false;
  const key = ticketCompletionDateKey(ticket);
  return Boolean(key) && key >= range.startKey && key <= range.endKey;
}

function isTicketCompletedInActiveDateFilter(ticket) {
  return isTicketCompletedInDateRange(ticket, getCompletedDateFilterRange());
}

function isTicketCompletedToday(ticket) {
  return isTicketCompletedInDateRange(ticket, getCompletedDateFilterRange("completed-today"));
}

function setTicketOutsideHoursFilter(on) {
  if (!ticketSortFilter) return;
  if (on) {
    if (ticketSortFilter.value !== "outside-hours") setTicketSortFilter("outside-hours");
    return;
  }
  if (ticketSortFilter.value === "outside-hours") setTicketSortFilter(DEFAULT_TICKET_SORT);
}

function ticketHasEndDate(ticket) {
  return Boolean(parseTicketDate(ticket?.["End date"]));
}

function getTicketCompletionError(ticket) {
  const juniorError = getJuniorCompletionError(ticket);
  if (juniorError) return juniorError;
  if (!isTicketCompleted(ticket)) return "";
  if (ticketHasEndDate(ticket)) return "";
  return "End date is required before marking a ticket as Completed.";
}

/** When the user selects Status = Completed, default End date to today (overwrite). */
function onTicketStatusChangeForEndDate(event) {
  const statusField = event?.target;
  if (!statusField) return;
  const formElement = statusField.form;
  const formKind = formElement === ticketEditForm ? "edit" : "create";
  syncOutsideHoursFormField(formKind, formKind === "edit" ? activeEditTicket : null, {
    forceOutsideHours: formKind === "edit" && activeEditForceOutsideHours
  });
  const formKindTicket = formKind === "edit"
    ? { ...(activeEditTicket || {}), Status: statusField.value, Assignees: formatAssignees(getEditTicketAssignees()), Owner: ticketEditForm?.elements?.Owner?.value || activeEditTicket?.Owner }
    : { Status: statusField.value, Assignees: formatAssignees(getNewTicketOwners()), Owner: primaryOwnerFromAssignees(getNewTicketOwners()) };
  syncJuniorCompletionNote(formKind, formKindTicket);
  if (currentUserIsJuniorOnTicket(formKindTicket) && statusClass(statusField.value) === "status-completed") {
    statusField.value = PARTIAL_COMPLETE_STATUS;
    alert(JUNIOR_COMPLETE_MESSAGE);
    return;
  }
  if (statusClass(statusField.value) !== "status-completed") return;
  setTicketFormDateToToday(formElement, "End date");
}

function isTicketOverdue(ticket) {
  if (isTicketCompleted(ticket)) return false;
  const endDate = parseTicketDate(ticket["End date"]);
  if (!endDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(endDate);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

function ticketResolutionDays(ticket) {
  if (!isTicketCompleted(ticket)) return null;
  const created = parseTicketDate(ticket.createdOn) || parseTicketDate(ticket["Start date"]);
  const closed = parseTicketDate(deriveEffectiveCompletionStamp(ticket)) || parseTicketDate(ticket["End date"]);
  if (!created || !closed) return null;
  const days = (closed.getTime() - created.getTime()) / 86400000;
  return days >= 0 ? days : null;
}

function averageResolutionDays(tickets) {
  const days = tickets.map(ticketResolutionDays).filter((value) => value !== null);
  if (!days.length) return null;
  return Math.round(days.reduce((sum, value) => sum + value, 0) / days.length);
}

function formatResolutionDays(days) {
  if (days === null || days === undefined) return "—";
  if (days === 0) return "<1d";
  return `${days}d`;
}

function computeOwnerPerformance(tickets, owner) {
  const assigned = tickets.filter((ticket) => ticketHasAssignee(ticket, owner));
  const completed = assigned.filter(isTicketCompleted);

  return {
    owner,
    assigned: assigned.length,
    completed: completed.length,
    completionRate: assigned.length ? Math.round((completed.length / assigned.length) * 100) : 0,
    inProgress: assigned.filter((ticket) => {
      const cls = statusClass(ticket.Status);
      return cls === "status-progress" || cls === "status-partial";
    }).length,
    pending: assigned.filter((ticket) => ticket.Status === "Not started").length,
    blocked: assigned.filter((ticket) => statusClass(ticket.Status) === "status-blocked").length,
    overdue: assigned.filter(isTicketOverdue).length,
    highPriority: assigned.filter((ticket) => normalizePriority(ticket.Priority) === "80").length,
    avgCloseDays: averageResolutionDays(assigned)
  };
}

function isValidOwnerName(owner) {
  const name = cleanText(owner);
  if (!name) return false;
  if (EXCLUDED_TICKET_OWNERS.has(name)) return false;
  if (/^\*.*\*$/.test(name)) return false;
  return name.toLowerCase() !== "owner";
}

function getPerformanceOwners(tickets) {
  if (hasFullHierarchyAccess()) {
    const owners = new Set(collectTicketOwnerNames(tickets));
    getAllHierarchyUsers().forEach((name) => owners.add(name));
    tickets.forEach((ticket) => {
      getTicketAssignees(ticket).forEach((owner) => {
        if (owner) owners.add(owner);
      });
    });
    return [...owners]
      .filter((owner) => cleanText(owner) && owner.toLowerCase() !== "owner" && !/^\*.*\*$/.test(owner))
      .sort((a, b) => a.localeCompare(b));
  }

  const visible = new Set(getVisibleOwnerNames().map((name) => name.toLowerCase()));
  const owners = new Set(getVisibleOwnerNames());
  tickets.forEach((ticket) => {
    getTicketAssignees(ticket).forEach((owner) => {
      if (isValidOwnerName(owner) && visible.has(owner.toLowerCase())) owners.add(owner);
    });
  });
  EXCLUDED_TICKET_OWNERS.forEach((name) => owners.delete(name));
  return [...owners].sort((a, b) => a.localeCompare(b));
}

function populatePerformanceOwnerFilter(tickets) {
  if (!performanceOwnerFilter) return;
  const selected = performanceOwnerFilter.value;
  const owners = getPerformanceOwners(tickets);
  performanceOwnerFilter.innerHTML = [
    '<option value="">All employees</option>',
    ...owners.map((owner) => `<option value="${escapeHtml(owner)}">${escapeHtml(owner)}</option>`)
  ].join("");
  if (owners.includes(selected) || selected === "") {
    performanceOwnerFilter.value = selected;
  }
}

const PERFORMANCE_TYPE_FALLBACKS = ["Daily - Infra", "Daily - SAP", "SAP", "Infra", "MOM"];

function getPerformanceTypes(tickets) {
  const types = new Set(PERFORMANCE_TYPE_FALLBACKS);
  tickets.forEach((ticket) => {
    const type = cleanText(ticket.Type);
    if (type) types.add(type);
  });
  return [...types].sort((a, b) => a.localeCompare(b));
}

function populatePerformanceTypeFilter(tickets) {
  if (!performanceTypeFilter) return;
  const selected = performanceTypeFilter.value;
  const types = getPerformanceTypes(tickets);
  performanceTypeFilter.innerHTML = [
    '<option value="">All types</option>',
    ...types.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`)
  ].join("");
  if (types.includes(selected) || selected === "") {
    performanceTypeFilter.value = selected;
  }
}

function filterTicketsByPerformanceType(tickets, typeValue = cleanText(performanceTypeFilter?.value)) {
  if (!typeValue) return tickets;
  return tickets.filter((ticket) => cleanText(ticket.Type) === typeValue);
}

function getPerformanceFilteredTickets(tickets = getValidTickets()) {
  let result = filterTicketsByPerformancePeriod(tickets, selectedPerformancePeriod);
  result = filterTicketsByPerformanceType(result);
  const selectedOwner = cleanText(performanceOwnerFilter?.value);
  if (selectedOwner) {
    result = result.filter((ticket) => ticketHasAssignee(ticket, selectedOwner));
  } else {
    result = result.filter((ticket) => isValidOwnerName(ticket.Owner));
  }
  return sortTicketsForPeriodDisplay(result);
}

function downloadPerformanceCsv() {
  downloadCsv(getPerformanceFilteredTickets(), "tarmal-employee-work");
}

function renderPerformanceTeamTable(tickets, owners) {
  if (!performanceTeamRows) return;
  const rows = owners
    .map((owner) => computeOwnerPerformance(tickets, owner))
    .sort((a, b) => b.assigned - a.assigned || b.completionRate - a.completionRate);

  if (!rows.length) {
    performanceTeamRows.innerHTML = '<tr class="empty-row"><td colspan="9">No employee ticket data available.</td></tr>';
    return;
  }

  const teamAvgCompletion = rows.length
    ? Math.round(rows.reduce((sum, row) => sum + row.completionRate, 0) / rows.length)
    : 0;

  performanceTeamRows.innerHTML = rows.map((row) => {
    const rateClass = row.completionRate >= teamAvgCompletion ? "perf-rate-good" : "perf-rate-low";
    return `
      <tr class="performance-row" data-owner="${escapeHtml(row.owner)}">
        <td class="perf-name-col">
          <span class="owner-chip"><span class="owner-avatar">${escapeHtml(ownerInitials(row.owner))}</span>${escapeHtml(row.owner)}</span>
        </td>
        <td>${row.assigned}</td>
        <td>${row.completed}</td>
        <td><span class="perf-rate-pill ${rateClass}">${row.completionRate}%</span></td>
        <td>${row.inProgress}</td>
        <td>${row.blocked}</td>
        <td>${row.overdue}</td>
        <td>${row.highPriority}</td>
        <td>${escapeHtml(formatResolutionDays(row.avgCloseDays))}</td>
      </tr>
    `;
  }).join("");

  performanceTeamRows.querySelectorAll(".performance-row").forEach((row) => {
    row.addEventListener("click", () => {
      if (!performanceOwnerFilter) return;
      performanceOwnerFilter.value = row.dataset.owner || "";
      renderTickets();
    });
  });
}

function renderPerformancePeriodMatrixCell(ticket, periodId) {
  if (!ticket) {
    return '<span class="perf-matrix-empty">—</span>';
  }

  const matchLabel = getTicketPeriodMatchLabel(ticket, periodId);
  const status = ticket.Status || "Blank";
  const priority = formatPriorityLabel(ticket.Priority);
  const meta = [priority, matchLabel].filter(Boolean).join(" · ");
  const canEdit = canEditTickets() && ticket.sheetRow;
  const editButton = canEdit
    ? `
      <button
        class="perf-matrix-edit-button ticket-edit-button"
        type="button"
        data-sheet-row="${ticket.sheetRow}"
        aria-label="Edit ticket"
        title="Edit ticket"
      >
        <span class="edit-icon" aria-hidden="true"></span>
      </button>
    `
    : "";

  let parentLine = "";
  if (isSubtaskTicket(ticket)) {
    const parent = getParentTicket(ticket);
    const parentTitle = cleanText(parent?.Task) || (ticket.parentSheetRow ? `Row ${ticket.parentSheetRow}` : "");
    if (parentTitle) {
      parentLine = `
        <div class="perf-matrix-parent" title="Sub-task of: ${escapeHtml(parentTitle)}">
          <span class="perf-matrix-parent-label">Sub-task of:</span>
          <span class="perf-matrix-parent-task">${escapeHtml(parentTitle)}</span>
        </div>
      `;
    }
  }

  return `
    <div class="perf-matrix-task ${statusClass(ticket.Status)}${isTicketOverdue(ticket) ? " perf-matrix-overdue" : ""}">
      <div class="perf-matrix-task-head">
        <div class="perf-matrix-task-title" title="${escapeHtml(ticket.Task || "Untitled")}">${escapeHtml(ticket.Task || "Untitled")}</div>
        ${editButton}
      </div>
      ${parentLine}
      <div class="perf-matrix-task-meta">
        <span class="status-pill ${statusClass(status)}">${escapeHtml(status)}</span>
        ${meta ? `<span class="perf-matrix-task-detail">${escapeHtml(meta)}</span>` : ""}
      </div>
    </div>
  `;
}

function bindPerformanceMatrixEditButtons() {
  if (!performancePeriodRows || !canEditTickets()) return;

  performancePeriodRows.querySelectorAll(".perf-matrix-edit-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openTicketEditor(button.dataset.sheetRow);
    });
  });
}

function renderPerformancePeriodTable(tickets, owners, selectedOwner = "", periodId = selectedPerformancePeriod) {
  if (!performancePeriodRows || !performancePeriodHead) return;

  const periodLabel = getPerformancePeriodLabel(periodId);
  if (performancePeriodTitle) {
    performancePeriodTitle.textContent = selectedOwner
      ? `${selectedOwner} — ${periodLabel}`
      : `Employee Work — ${periodLabel}`;
  }

  const visibleOwners = selectedOwner ? [selectedOwner] : owners;
  const columns = visibleOwners
    .map((owner) => {
      const ownerTickets = sortTicketsForPeriodDisplay(
        tickets.filter((ticket) => ticketHasAssignee(ticket, owner))
      );
      return { owner, tickets: ownerTickets };
    })
    .sort((a, b) => b.tickets.length - a.tickets.length || a.owner.localeCompare(b.owner));

  const totalTasks = columns.reduce((sum, column) => sum + column.tickets.length, 0);
  if (performancePeriodTotal) {
    performancePeriodTotal.textContent = `${totalTasks} task${totalTasks === 1 ? "" : "s"}`;
  }

  if (!columns.length) {
    performancePeriodHead.innerHTML = "";
    performancePeriodRows.innerHTML = '<tr class="empty-row"><td>No employee data available.</td></tr>';
    return;
  }

  performancePeriodHead.innerHTML = `
    <tr>
      <th class="perf-matrix-row-num" scope="col">#</th>
      ${columns.map((column) => {
        const completed = column.tickets.filter(isTicketCompleted).length;
        return `
          <th class="perf-matrix-col" scope="col" data-owner="${escapeHtml(column.owner)}">
            <button class="perf-matrix-col-btn" type="button" title="Filter by ${escapeHtml(column.owner)}">
              <span class="perf-matrix-col-top">
                <span class="owner-avatar">${escapeHtml(ownerInitials(column.owner))}</span>
                <span class="perf-matrix-col-name">${escapeHtml(column.owner)}</span>
              </span>
              <span class="perf-matrix-col-stats">${column.tickets.length} tasks · ${completed} done</span>
            </button>
          </th>
        `;
      }).join("")}
    </tr>
  `;

  const maxRows = Math.max(...columns.map((column) => column.tickets.length), 0);
  if (!maxRows) {
    performancePeriodRows.innerHTML = `
      <tr class="empty-row">
        <td colspan="${columns.length + 1}">No tasks in ${escapeHtml(periodLabel.toLowerCase())}</td>
      </tr>
    `;
  } else {
    performancePeriodRows.innerHTML = Array.from({ length: maxRows }, (_, index) => `
      <tr>
        <th class="perf-matrix-row-num" scope="row">${index + 1}</th>
        ${columns.map((column) => `
          <td class="perf-matrix-cell">${renderPerformancePeriodMatrixCell(column.tickets[index], periodId)}</td>
        `).join("")}
      </tr>
    `).join("");
  }

  performancePeriodHead.querySelectorAll(".perf-matrix-col-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const owner = button.closest("[data-owner]")?.dataset.owner || "";
      if (!performanceOwnerFilter || !owner) return;
      performanceOwnerFilter.value = owner;
      renderTickets();
    });
  });

  bindPerformanceMatrixEditButtons();
}

function renderPerformanceRecent(tickets, selectedOwner = "") {
  if (!perfRecentList) return;
  const openTickets = tickets
    .filter((ticket) => !isTicketCompleted(ticket))
    .sort((a, b) => ticketLatestActivityTimestamp(b) - ticketLatestActivityTimestamp(a))
    .slice(0, 6);

  if (!openTickets.length) {
    const message = selectedOwner
      ? `No open tasks for ${selectedOwner}`
      : "No open tasks";
    perfRecentList.innerHTML = `<div class="breakdown-empty">${escapeHtml(message)}</div>`;
    return;
  }

  perfRecentList.innerHTML = openTickets.map((ticket) => {
    const overdue = isTicketOverdue(ticket);
    return `
      <article class="dashboard-recent-item ${statusClass(ticket.Status)}${overdue ? " perf-overdue-item" : ""}">
        <div class="dashboard-recent-head">
          <strong>${escapeHtml(ticket.Task)}</strong>
          <span class="status-pill ${statusClass(ticket.Status)}">${escapeHtml(ticket.Status || "Blank")}</span>
        </div>
        <div class="dashboard-recent-meta">
          <span class="owner-chip">
            <span class="owner-avatar">${escapeHtml(ownerInitials(ticket.Owner))}</span>
            ${escapeHtml(formatTicketAssignees(ticket) || "No owner")}
          </span>
          <span>${escapeHtml(formatPriorityLabel(ticket.Priority))}</span>
          <span>${overdue ? "Overdue" : escapeHtml(formatActivityTime(ticket))}</span>
        </div>
        ${getTicketRemarksRichHtml(ticket) ? `<p class="dashboard-recent-remarks">${getTicketRemarksRichHtml(ticket)}</p>` : ""}
      </article>
    `;
  }).join("");
}

function renderPerformance(tickets) {
  if (!performanceSubtitle) return;

  const periodId = selectedPerformancePeriod;
  const periodLabel = getPerformancePeriodLabel(periodId);
  populatePerformanceOwnerFilter(tickets);
  populatePerformanceTypeFilter(tickets);

  const selectedType = cleanText(performanceTypeFilter?.value);
  const periodTickets = filterTicketsByPerformanceType(
    filterTicketsByPerformancePeriod(tickets, periodId),
    selectedType
  );

  const owners = getPerformanceOwners(tickets);
  const selectedOwner = cleanText(performanceOwnerFilter?.value);
  const scopedTickets = selectedOwner
    ? periodTickets.filter((ticket) => ticketHasAssignee(ticket, selectedOwner))
    : periodTickets.filter((ticket) => isValidOwnerName(ticket.Owner));

  const completed = scopedTickets.filter(isTicketCompleted).length;
  const stats = {
    assigned: scopedTickets.length,
    completed,
    completionRate: scopedTickets.length ? Math.round((completed / scopedTickets.length) * 100) : 0,
    inProgress: scopedTickets.filter((ticket) => ticket.Status === "In progress").length,
    pending: scopedTickets.filter((ticket) => ticket.Status === "Not started").length,
    blocked: scopedTickets.filter((ticket) => statusClass(ticket.Status) === "status-blocked").length,
    overdue: scopedTickets.filter(isTicketOverdue).length,
    highPriority: scopedTickets.filter((ticket) => normalizePriority(ticket.Priority) === "80").length,
    avgCloseDays: averageResolutionDays(scopedTickets)
  };

  if (perfAssignedCount) perfAssignedCount.textContent = stats.assigned;
  if (perfCompletedCount) perfCompletedCount.textContent = stats.completed;
  if (perfProgressCount) perfProgressCount.textContent = stats.inProgress;
  if (perfPendingCount) perfPendingCount.textContent = stats.pending;
  if (perfCompletionRate) perfCompletionRate.textContent = `${stats.completionRate}%`;
  if (perfBlockedCount) perfBlockedCount.textContent = stats.blocked;
  if (perfOverdueCount) perfOverdueCount.textContent = stats.overdue;
  if (perfHighPriorityCount) perfHighPriorityCount.textContent = stats.highPriority;
  if (perfAvgCloseDays) perfAvgCloseDays.textContent = formatResolutionDays(stats.avgCloseDays);

  const typeSuffix = selectedType ? ` · ${selectedType}` : "";
  performanceSubtitle.textContent = selectedOwner
    ? `${stats.assigned} tasks for ${selectedOwner} in ${periodLabel}${typeSuffix} · ${stats.completionRate}% completed`
    : `${scopedTickets.length} tasks across ${owners.length} employees in ${periodLabel}${typeSuffix} · ${stats.completionRate}% completed`;

  if (performanceTeamTotal) {
    performanceTeamTotal.textContent = `${owners.length} employee${owners.length === 1 ? "" : "s"}`;
  }

  if (performanceTeamPanel) {
    performanceTeamPanel.hidden = Boolean(selectedOwner);
  }
  if (performanceDetailLayout) {
    performanceDetailLayout.hidden = false;
  }

  renderPerformanceTeamTable(periodTickets, owners);
  renderPerfTeamWorkloadChart(perfTeamChart, owners, periodTickets);
  renderPerformancePeriodTable(periodTickets, owners, selectedOwner, periodId);

  const statusEmptyMessage = selectedOwner && !scopedTickets.length
    ? `No tickets assigned to ${selectedOwner}`
    : "No ticket data available";
  const typeEmptyMessage = selectedOwner && !scopedTickets.length
    ? `No ticket types for ${selectedOwner}`
    : "No ticket data available";
  const priorityEmptyMessage = selectedOwner && !scopedTickets.length
    ? `No priority data for ${selectedOwner}`
    : "No ticket data available";

  if (perfStatusTitle) perfStatusTitle.textContent = selectedOwner ? `${selectedOwner} — Status` : "Status Mix";
  if (perfRecentTitle) perfRecentTitle.textContent = selectedOwner ? `${selectedOwner} — Open Tasks` : "Active Workload";
  if (perfStatusTotal) perfStatusTotal.textContent = `${scopedTickets.length} tickets`;
  if (perfTypeTotal) perfTypeTotal.textContent = `${scopedTickets.length} tickets`;
  if (perfPriorityTotal) perfPriorityTotal.textContent = `${scopedTickets.length} tickets`;

  renderPerfDonutChart(
    perfStatusList,
    countBy(scopedTickets, "Status"),
    { centerLabel: "Tasks", emptyMessage: statusEmptyMessage, colorFn: statusChartColor }
  );
  renderPerfBarChart(
    perfTypeList,
    countBy(scopedTickets, "Type"),
    { emptyMessage: typeEmptyMessage }
  );
  renderPerfDonutChart(
    perfPriorityList,
    countByPriorityLabel(scopedTickets),
    {
      centerLabel: "Tasks",
      emptyMessage: priorityEmptyMessage,
      colorFn: (label) => {
        if (label === "High") return "#dc2626";
        if (label === "Medium") return "#d97706";
        if (label === "Low") return "#16a34a";
        return "#64748b";
      }
    }
  );
  renderPerformanceRecent(scopedTickets, selectedOwner);
}

function formatDashboardActivityTime(ticket) {
  const stamp = ticket.lastUpdated || ticket.createdOn || ticket.closedOn || "";
  const parsed = parseTicketDate(stamp);
  if (!parsed) return "";
  try {
    return parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch (err) {
    return "";
  }
}

function renderDashboardRecent(tickets) {
  if (!dashboardRecentList) return;
  const todayTickets = getTodayActivityTickets(tickets).slice(0, 12);

  if (!todayTickets.length) {
    dashboardRecentList.innerHTML = '<div class="breakdown-empty">No activity today</div>';
    return;
  }

  dashboardRecentList.innerHTML = todayTickets
    .map((ticket) => {
      const activityLabel = formatTodayActivityLabel(ticket) || "Updated today";
      const timeLabel = formatDashboardActivityTime(ticket);
      const metaParts = [
        ticket.Owner || "No owner",
        activityLabel,
        timeLabel
      ].filter(Boolean);
      return `
      <article class="dashboard-recent-item ${statusClass(ticket.Status)}${showsMilestoneTodayHighlight(ticket) ? " milestone-today-item" : ""}">
        <div class="dashboard-recent-head">
          <strong>${escapeHtml(ticket.Task)}</strong>
          <span class="status-pill ${statusClass(ticket.Status)}">${escapeHtml(ticket.Status || "Blank")}</span>
        </div>
        <div class="dashboard-recent-meta">
          <span>${escapeHtml(metaParts.join(" • "))}</span>
        </div>
        ${renderScreenshotPreviewButton(ticket)}
        ${getTicketRemarksRichHtml(ticket) ? `<p class="dashboard-recent-remarks">${getTicketRemarksRichHtml(ticket)}</p>` : ""}
      </article>
    `;
    })
    .join("");

  bindScreenshotPreviewButtons(dashboardRecentList);
}

function renderLatestTickets(tickets) {
  if (!latestTicketList) return;
  const todayTickets = getTodayActivityTickets(tickets);

  if (!todayTickets.length) {
    latestTicketList.innerHTML = '<div class="latest-item status-other"><strong>No activity today</strong></div>';
    return;
  }

  latestTicketList.innerHTML = todayTickets
    .map((ticket) => `
      <div class="latest-item ${statusClass(ticket.Status)}${showsMilestoneTodayHighlight(ticket) ? " milestone-today-item" : ""}">
        <strong>${escapeHtml(ticket.Task)}</strong>
        <div class="latest-meta">
          <span>${escapeHtml(ticket.Status || "Blank")}</span>
          <span>${escapeHtml(formatTicketAssignees(ticket) || "No owner")}</span>
          <span>${escapeHtml(formatTodayActivityLabel(ticket))}</span>
        </div>
        ${renderScreenshotPreviewButton(ticket)}
        ${getTicketRemarksRichHtml(ticket) ? `<p class="latest-remarks">${getTicketRemarksRichHtml(ticket)}</p>` : ""}
      </div>
    `)
    .join("");

  bindScreenshotPreviewButtons(latestTicketList);
}

function canEditTickets() {
  return Auth.canEditTickets();
}

function toInputDateValue(value) {
  if (isPlaceholderDate(value)) return "";
  const text = cleanText(value);
  if (!text) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const parsed = parseTicketDate(text);
  if (!parsed) return "";
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function clearTicketEditDirtyState() {
  ticketEditDirtyFields = new Set();
}

function markTicketEditFieldDirty(fieldName) {
  const key = String(fieldName || "").trim();
  if (!key) return;
  ticketEditDirtyFields.add(key);
}

function isTicketEditFieldDirty(fieldName) {
  return ticketEditDirtyFields.has(String(fieldName || "").trim());
}

function isTicketEditModalOpen() {
  return Boolean(ticketEditModal && !ticketEditModal.hidden);
}

function isTicketCreateModalOpen() {
  return Boolean(ticketCreateModal && !ticketCreateModal.hidden);
}

function isTicketFormModalOpen() {
  return isTicketCreateModalOpen() || isTicketEditModalOpen();
}

/** Ctrl/Cmd+C while create/edit ticket modal is open → Status = Completed. */
function setOpenTicketModalStatusCompleted() {
  const formElement = isTicketEditModalOpen()
    ? ticketEditForm
    : (isTicketCreateModalOpen() ? form : null);
  const statusSelect = formElement?.elements?.Status;
  if (!statusSelect) return false;

  const hasCompleted = Array.from(statusSelect.options).some(
    (option) => cleanText(option.value || option.textContent) === "Completed"
  );
  if (!hasCompleted) {
    const option = document.createElement("option");
    option.textContent = "Completed";
    statusSelect.appendChild(option);
  }

  if (cleanText(statusSelect.value) !== "Completed") {
    statusSelect.value = "Completed";
    if (cleanText(statusSelect.value) !== "Completed") {
      const match = Array.from(statusSelect.options).find(
        (option) => cleanText(option.textContent) === "Completed"
      );
      if (match) statusSelect.selectedIndex = match.index;
    }
  }

  // Always fire change so End-date / outside-hours / approval handlers run.
  statusSelect.dispatchEvent(new Event("change", { bubbles: true }));
  return cleanText(statusSelect.value) === "Completed"
    || cleanText(statusSelect.options[statusSelect.selectedIndex]?.textContent) === "Completed";
}

/** Ctrl/Cmd+S → same path as Submit Ticket / Save Changes. */
function submitOpenTicketModal() {
  if (isTicketEditModalOpen()) {
    if (ticketEditSubmitInFlight || ticketEditSaveButton?.disabled) return false;
    if (typeof ticketEditForm?.requestSubmit === "function") {
      ticketEditForm.requestSubmit(ticketEditSaveButton || undefined);
    } else {
      ticketEditSaveButton?.click();
    }
    return true;
  }
  if (isTicketCreateModalOpen()) {
    if (form?.classList.contains("ticket-form-submitting") || ticketFormSubmitButton?.disabled) {
      return false;
    }
    if (typeof form?.requestSubmit === "function") {
      form.requestSubmit(ticketFormSubmitButton || undefined);
    } else {
      ticketFormSubmitButton?.click();
    }
    return true;
  }
  return false;
}

/** Ctrl/Cmd+T → open New Ticket (create modal). Browser Ctrl+T already blocked by capture handler. */
function openNewTicketFromHotkey() {
  if (!Auth.hasPermission("createTicket")) return false;
  if (ticketDeleteConfirmModal && !ticketDeleteConfirmModal.hidden) return false;
  if (momPrintOptionsModal && !momPrintOptionsModal.hidden) return false;
  if (screenshotPreviewModal && !screenshotPreviewModal.hidden) return false;
  // Edit modal open: keep browser blocked, but don't stack create on top of edit.
  if (isTicketEditModalOpen()) return false;
  if (isTicketCreateModalOpen()) {
    form?.elements?.Task?.focus();
    return true;
  }
  openTicketCreateModal();
  return true;
}

/**
 * Capture-phase portal hotkeys — runs before bubble handlers and before Chrome
 * treats Ctrl+T as "new tab" when this document has focus.
 * Scoped to this page only (app.js); other sites are unaffected.
 */
function onPortalTicketHotkeyCapture(event) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = String(event.key || "").toLowerCase();

  // Ctrl/Cmd+T → New Ticket (always claim the shortcut on this portal page).
  if (key === "t" && !event.shiftKey) {
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") {
      event.stopImmediatePropagation();
    }
    openNewTicketFromHotkey();
    return;
  }

  // Modal-only: Completed + Save/Submit (also block browser Save / Copy while modal open).
  if (!isTicketFormModalOpen()) return;

  if (key === "c") {
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") {
      event.stopImmediatePropagation();
    }
    setOpenTicketModalStatusCompleted();
    return;
  }

  if (key === "s") {
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") {
      event.stopImmediatePropagation();
    }
    submitOpenTicketModal();
  }
}

function syncActiveEditTicketDateField(fieldName, value) {
  if (!activeEditTicket) return;
  const key = String(fieldName || "").trim();
  if (!key) return;
  activeEditTicket = {
    ...activeEditTicket,
    [key]: canonicalizeTicketDate(value) || ""
  };
}

function setDateFieldValue(formElement, fieldName, value, options = {}) {
  const field = formElement?.elements?.[fieldName];
  if (!field) return;
  // While Edit Ticket is open, never overwrite date inputs from ticket store / refresh /
  // re-open / remarks sync unless this is an explicit user action or a fresh populate.
  if (
    formElement === ticketEditForm
    && isTicketEditModalOpen()
    && !options.forcePopulate
    && !options.fromUser
  ) {
    return;
  }
  // Keep unsaved edit-form date edits (Today button / picker) across rebinds.
  if (
    options.respectDirty !== false
    && formElement === ticketEditForm
    && isTicketEditFieldDirty(fieldName)
    && !options.fromUser
  ) {
    return;
  }
  const inputValue = toInputDateValue(value);
  field.value = inputValue;
}

/** Set a create/edit date input to today and keep draft/dirty state in sync. */
function setTicketFormDateToToday(formElement, fieldName) {
  if (!formElement || !fieldName) return false;
  const field = formElement.elements?.[fieldName];
  if (!field) return false;
  const today = getTodayDateValue();
  const inputToday = toInputDateValue(today) || today;
  // Write the visible input and any save-time backing model in one step.
  setDateFieldValue(formElement, fieldName, inputToday, { fromUser: true, forcePopulate: true });
  if (formElement === ticketEditForm || formElement?.id === "ticketEditForm") {
    markTicketEditFieldDirty(fieldName);
    syncActiveEditTicketDateField(fieldName, inputToday);
    // Stamp pending locally so an in-flight sheet refresh cannot snap the table
    // (and a later re-open) back while the modal is still open.
    stampOpenEditDirtyDatesOntoLiveTickets();
  } else if (formElement === form && fieldName === "Milestone") {
    ticketCreateMilestoneTouched = true;
  }
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function bindTicketFormDateTodayButtons(root = document) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll("[data-date-today-field]").forEach((button) => {
    if (button.dataset.todayBound === "1") return;
    button.dataset.todayBound = "1";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const fieldName = button.getAttribute("data-date-today-field") || "";
      const formElement = button.closest("form")
        || (isTicketEditModalOpen() ? ticketEditForm : null)
        || form;
      if (!formElement || !fieldName) return;
      setTicketFormDateToToday(formElement, fieldName);
    });
  });
}

function bindTicketEditDateDirtyTracking() {
  if (!ticketEditForm) return;
  ["Start date", "End date", "Milestone"].forEach((fieldName) => {
    const field = ticketEditForm.elements?.[fieldName];
    if (!field || field.dataset.dirtyBound === "1") return;
    field.dataset.dirtyBound = "1";
    const markDirty = () => {
      markTicketEditFieldDirty(fieldName);
      syncActiveEditTicketDateField(fieldName, field.value);
    };
    field.addEventListener("input", markDirty);
    field.addEventListener("change", markDirty);
  });
}

function findTicketBySheetRow(sheetRow) {
  const row = Number(sheetRow);
  if (!row) return null;
  return getValidTickets().find((ticket) => Number(ticket.sheetRow) === row) || null;
}

function findTicketByIdentity(task, owner) {
  const key = ticketIdentityKey({ Task: task, Owner: owner });
  return getValidTickets().find((ticket) => ticketIdentityKey(ticket) === key) || null;
}

function resolveEditingSheetRow(data, ticket = {}) {
  const fromForm = Number(data.get("sheetRow"));
  if (fromForm) return fromForm;

  const fromActive = Number(activeEditTicket?.sheetRow);
  if (fromActive) return fromActive;

  const fromTicket = Number(ticket.sheetRow);
  if (fromTicket) return fromTicket;

  const task = String(data.get("Task") || ticket.Task || "").trim();
  const owner = cleanText(data.get("Owner") || ticket.Owner || "");
  return Number(findTicketByIdentity(task, owner)?.sheetRow) || 0;
}

async function ensureTicketSheetRow(ticket) {
  if (Number(ticket.sheetRow)) return Number(ticket.sheetRow);

  const ticketId = ticketStableId(ticket);
  if (ticketId) {
    const byId = getValidTickets().find((entry) => ticketStableId(entry) === ticketId);
    if (Number(byId?.sheetRow)) return Number(byId.sheetRow);
  }

  // Prefer pre-edit identity so a Task rename still resolves the same row.
  const identityTask = cleanText(ticket.identityTask || ticket.Task);
  const identityOwner = cleanText(ticket.identityOwner || ticket.Owner);
  const match = findTicketByIdentity(identityTask, identityOwner);
  if (match?.sheetRow) return Number(match.sheetRow);

  if (!SHEET_WEB_APP_URL) return 0;

  await refreshFromSheet({ skipScreenshotSync: true });
  if (ticketId) {
    const refreshedById = getValidTickets().find((entry) => ticketStableId(entry) === ticketId);
    if (Number(refreshedById?.sheetRow)) return Number(refreshedById.sheetRow);
  }
  const refreshed = findTicketByIdentity(identityTask, identityOwner);
  return Number(refreshed?.sheetRow) || 0;
}

function populateTicketEditOwnerSelect(selectedOwner = "", selectedAssignees = null) {
  const hiddenOwner = ticketEditForm?.elements?.Owner;
  const assignees = parseAssignees(selectedAssignees && selectedAssignees.length ? selectedAssignees : selectedOwner);
  const owners = [...getVisibleOwnerNames()];
  assignees.forEach((name) => {
    if (name && isSelectableTicketOwner(name) && !owners.includes(name)) owners.push(name);
  });
  const selected = new Set(assignees.map((name) => name.toLowerCase()));

  if (ticketEditOwnerPanel && ticketEditOwnerTrigger) {
    ticketEditOwnerPanel.innerHTML = owners.map((owner) => `
      <label class="multi-select-option">
        <input type="checkbox" value="${escapeHtml(owner)}" ${selected.has(owner.toLowerCase()) ? "checked" : ""}>
        <span>${escapeHtml(owner)}</span>
      </label>
    `).join("");
    ticketEditOwnerPanel.querySelectorAll("input[type='checkbox']").forEach((input) => {
      input.addEventListener("change", () => {
        updateTicketEditOwnerLabel();
        syncJuniorCompletionNote("edit", {
          ...(activeEditTicket || {}),
          Assignees: formatAssignees(getEditTicketAssignees()),
          Owner: primaryOwnerFromAssignees(getEditTicketAssignees()),
          Status: ticketEditForm?.elements?.Status?.value
        });
      });
    });
    if (!ticketEditOwnerTrigger.dataset.bound) {
      ticketEditOwnerTrigger.dataset.bound = "1";
      ticketEditOwnerTrigger.addEventListener("click", (event) => {
        event.stopPropagation();
        const willOpen = ticketEditOwnerPanel.hidden;
        closeMultiFilterPanels(willOpen ? ticketEditOwnerPanel : null);
        ticketEditOwnerPanel.hidden = !willOpen;
        ticketEditOwnerTrigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
      ticketEditOwnerPanel.addEventListener("click", (event) => event.stopPropagation());
    }
    updateTicketEditOwnerLabel();
  }

  if (hiddenOwner) {
    hiddenOwner.value = primaryOwnerFromAssignees(assignees) || cleanText(selectedOwner) || "";
  }
}

function isSubtaskTicket(ticket) {
  return Number(ticket?.parentSheetRow) > 0;
}

function getParentTicket(ticket) {
  const parentRow = Number(ticket?.parentSheetRow);
  return parentRow ? findTicketBySheetRow(parentRow) : null;
}

/** Drop legacy collapse maps so v2 force-collapse prefs cannot hide open children. */
function purgeLegacySubtaskCollapsePrefs() {
  try {
    if (localStorage.getItem(SUBTASK_COLLAPSE_KEY_LEGACY) != null) {
      localStorage.removeItem(SUBTASK_COLLAPSE_KEY_LEGACY);
    }
    if (localStorage.getItem(SUBTASK_COLLAPSE_KEY_V2) != null) {
      localStorage.removeItem(SUBTASK_COLLAPSE_KEY_V2);
    }
  } catch {
    /* ignore */
  }
}

/** Panel-specific collapse prefs: { tickets: { row: bool }, projects: { row: bool } }. Legacy flat { row: true } migrates to tickets. */
function readCollapsedSubtaskParents() {
  purgeLegacySubtaskCollapsePrefs();
  try {
    const parsed = JSON.parse(localStorage.getItem(SUBTASK_COLLAPSE_KEY) || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { tickets: {}, projects: {} };
    }
    const hasPanelKeys = Object.prototype.hasOwnProperty.call(parsed, "tickets")
      || Object.prototype.hasOwnProperty.call(parsed, "projects");
    if (!hasPanelKeys) {
      // Legacy flat map of collapsed parents — keep under tickets only.
      return { tickets: parsed, projects: {} };
    }
    return {
      tickets: parsed.tickets && typeof parsed.tickets === "object" && !Array.isArray(parsed.tickets)
        ? parsed.tickets
        : {},
      projects: parsed.projects && typeof parsed.projects === "object" && !Array.isArray(parsed.projects)
        ? parsed.projects
        : {}
    };
  } catch {
    return { tickets: {}, projects: {} };
  }
}

function normalizeSubtaskCollapsePanel(panel) {
  return panel === "projects" ? "projects" : "tickets";
}

/** Default when no saved preference: tickets expanded, projects collapsed. */
function defaultSubtaskParentCollapsed(panel) {
  return normalizeSubtaskCollapsePanel(panel) === "projects";
}

/** Whether this session is showing completed children for a parent. */
function isSessionShowingCompletedSubtasks(sheetRow, panel = "tickets") {
  const scope = normalizeSubtaskCollapsePanel(panel);
  const row = Number(sheetRow);
  return Boolean(row && sessionExpandedCompletedParents[scope]?.has(row));
}

function setSessionShowCompletedSubtasks(sheetRow, show, panel = "tickets") {
  const scope = normalizeSubtaskCollapsePanel(panel);
  const row = Number(sheetRow);
  if (!row) return;
  if (!sessionExpandedCompletedParents[scope]) {
    sessionExpandedCompletedParents[scope] = new Set();
  }
  if (show) sessionExpandedCompletedParents[scope].add(row);
  else sessionExpandedCompletedParents[scope].delete(row);
}

/**
 * Collapse state for a parent row.
 * Tickets default expanded (open children visible); completed children are filtered
 * separately via session show-completed until the user reveals them.
 */
function isSubtaskParentCollapsed(sheetRow, panel = "tickets") {
  const scope = normalizeSubtaskCollapsePanel(panel);
  const key = String(sheetRow);
  const state = readCollapsedSubtaskParents()[scope] || {};
  if (Object.prototype.hasOwnProperty.call(state, key)) {
    return Boolean(state[key]);
  }
  return defaultSubtaskParentCollapsed(scope);
}

function setSubtaskParentCollapsed(sheetRow, collapsed, panel = "tickets") {
  const scope = normalizeSubtaskCollapsePanel(panel);
  const all = readCollapsedSubtaskParents();
  const state = { ...(all[scope] || {}) };
  const key = String(sheetRow);
  const row = Number(sheetRow);
  const nextCollapsed = Boolean(collapsed);
  // Always persist explicit preference so panel defaults only apply when unset.
  state[key] = nextCollapsed;
  all[scope] = state;
  localStorage.setItem(SUBTASK_COLLAPSE_KEY, JSON.stringify(all));

  // Collapsing clears show-completed; expanding does not auto-reveal completed kids.
  if (nextCollapsed) {
    setSessionShowCompletedSubtasks(row, false, scope);
  }
}

/** Hide completed subtasks while parent is expanded but show-completed is off. */
function isCompletedSubtaskHidden(ticket, panel) {
  if (!isSubtaskTicket(ticket) || !isTicketCompleted(ticket)) return false;
  const parentRow = Number(ticket.parentSheetRow);
  if (!parentRow) return false;
  return !isSessionShowingCompletedSubtasks(parentRow, panel);
}

function getChildSubtasks(parentSheetRow, tickets) {
  const parentRow = Number(parentSheetRow);
  if (!parentRow) return [];
  return tickets.filter((ticket) => Number(ticket.parentSheetRow) === parentRow);
}

function groupTicketsWithSubtasks(tickets) {
  const list = Array.isArray(tickets) ? tickets : [];
  const byRow = new Map();
  list.forEach((ticket) => {
    const row = Number(ticket.sheetRow);
    if (row) byRow.set(row, ticket);
  });

  const childrenByParent = new Map();
  list.forEach((ticket) => {
    if (!isSubtaskTicket(ticket)) return;
    const parentRow = Number(ticket.parentSheetRow);
    const parent = byRow.get(parentRow);
    if (!parent || isSubtaskTicket(parent)) return;
    if (!childrenByParent.has(parentRow)) childrenByParent.set(parentRow, []);
    childrenByParent.get(parentRow).push(ticket);
  });

  const placed = new Set();
  const grouped = [];

  list.forEach((ticket) => {
    const row = Number(ticket.sheetRow) || ticketIdentityKey(ticket);
    if (placed.has(row)) return;

    if (isSubtaskTicket(ticket)) {
      const parentRow = Number(ticket.parentSheetRow);
      const parent = byRow.get(parentRow);
      if (parent && !isSubtaskTicket(parent)) return;
      grouped.push(ticket);
      placed.add(row);
      return;
    }

    grouped.push(ticket);
    placed.add(row);
    (childrenByParent.get(Number(ticket.sheetRow)) || []).forEach((child) => {
      const childKey = Number(child.sheetRow) || ticketIdentityKey(child);
      if (placed.has(childKey)) return;
      grouped.push(child);
      placed.add(childKey);
    });
  });

  return grouped;
}

function resetTicketCreateParent() {
  if (ticketFormParentSheetRow) ticketFormParentSheetRow.value = "";
  if (ticketCreateParentContext) ticketCreateParentContext.hidden = true;
  if (ticketCreateParentLabel) ticketCreateParentLabel.textContent = "";
  if (ticketFormSubmitLabel) ticketFormSubmitLabel.textContent = "Submit Ticket";
  setTicketCompanyLocked(form, false);
  ticketCreateCompanyTouched = false;
  syncTicketCompanyFromForm("create");
}

function openSubtaskCreateModal(parentSheetRow) {
  const parent = findTicketBySheetRow(parentSheetRow);
  if (!parent) {
    alert("Could not find the parent task.");
    return;
  }
  if (!Auth.hasPermission("createTicket")) {
    alert("You do not have permission to create tickets.");
    return;
  }
  resetTicketCreateParent();
  setActiveTab("tickets");
  if (ticketCreateModal) ticketCreateModal.hidden = false;
  document.body.classList.add("modal-open");
  if (ticketFormParentSheetRow) ticketFormParentSheetRow.value = String(parent.sheetRow);
  if (ticketCreateParentContext) ticketCreateParentContext.hidden = false;
  if (ticketCreateParentLabel) ticketCreateParentLabel.textContent = parent.Task || "Parent task";
  if (ticketFormSubmitLabel) ticketFormSubmitLabel.textContent = "Create Sub-task";
  const childTypeDefault = defaultChildTypeFromParentType(parent.Type)
    || fallbackTypeForNonAdmin(parent.Type)
    || "Daily - Infra";
  syncTicketTypeSelectOptions(form?.elements?.Type, {
    mode: "create",
    currentType: childTypeDefault
  });
  if (form?.elements["Raised By"] && parent["Raised By"]) {
    form.elements["Raised By"].value = parent["Raised By"];
  }
  resetSurajTicketCreateTracking();
  if (cleanText(form?.elements?.["Raised By"]?.value)) {
    ticketCreateRaisedByTouched = true;
  }
  applyDefaultTicketFormOwner();
  applySurajTicketCreateDefaults({ force: true });
  // Project SAP/Infra parent Type wins over Suraj's Daily - SAP create default.
  applySubtaskTypeDefaultFromParent({ force: true });
  applyParentCompanyToForm(form, parent, { lock: true });
  resetTicketFormFocusToggle();
  syncOutsideHoursFormField("create");
  form?.elements.Task?.focus();
}

function populateTicketEditParentContext(ticket) {
  const parent = getParentTicket(ticket);
  if (ticketEditParentSheetRow) {
    ticketEditParentSheetRow.value = isSubtaskTicket(ticket) ? String(ticket.parentSheetRow) : "";
  }
  if (ticketEditParentContext && ticketEditParentLink) {
    if (parent) {
      ticketEditParentContext.hidden = false;
      ticketEditParentLink.textContent = parent.Task || `Row ${ticket.parentSheetRow}`;
      ticketEditParentLink.dataset.sheetRow = String(parent.sheetRow);
    } else if (isSubtaskTicket(ticket)) {
      ticketEditParentContext.hidden = false;
      ticketEditParentLink.textContent = `Parent row ${ticket.parentSheetRow}`;
      ticketEditParentLink.dataset.sheetRow = String(ticket.parentSheetRow);
    } else {
      ticketEditParentContext.hidden = true;
      ticketEditParentLink.textContent = "";
      ticketEditParentLink.dataset.sheetRow = "";
    }
  }
  if (addSubtaskFromEditButton) {
    addSubtaskFromEditButton.hidden = !ticket.sheetRow || isSubtaskTicket(ticket);
  }
  if (parent) applyParentCompanyToForm(ticketEditForm, parent, { lock: true });
  else setTicketCompanyLocked(ticketEditForm, false);
}

function openTicketCreateModal() {
  if (!Auth.hasPermission("createTicket")) {
    alert("You do not have permission to create tickets.");
    return;
  }
  if (!ticketCreateModal) return;
  if (!ticketFormParentSheetRow?.value) resetTicketCreateParent();
  setActiveTab("tickets");
  ticketCreateModal.hidden = false;
  document.body.classList.add("modal-open");
  const parentForCreate = resolveCreateFormParentTicket();
  const parentChildType = defaultChildTypeFromParentType(parentForCreate?.Type);
  const createTypeSeed = cleanText(form?.elements?.Type?.value)
    || parentChildType
    || "Daily - Infra";
  syncTicketTypeSelectOptions(form?.elements?.Type, {
    mode: "create",
    currentType: createTypeSeed
  });
  resetSurajTicketCreateTracking();
  applyDefaultTicketFormOwner();
  applySurajTicketCreateDefaults({ force: true });
  // Child create with parentId: apply SAP/Infra → Daily default when Type is empty.
  applySubtaskTypeDefaultFromParent({ force: false });
  if (parentForCreate) applyParentCompanyToForm(form, parentForCreate, { lock: true });
  else setTicketCompanyLocked(form, false);
  setRecurrenceFormState("ticketForm", null);
  if (form?.elements?.Status) {
    form.elements.Status.value = "Not started";
  }
  resetTicketFormFocusToggle();
  syncOutsideHoursFormField("create");
  syncJuniorCompletionNote("create", {
    Assignees: formatAssignees(getNewTicketOwners()),
    Owner: primaryOwnerFromAssignees(getNewTicketOwners()),
    Status: form?.elements?.Status?.value
  });
  form?.elements.Task?.focus();
}

const duplicateTicketInFlight = new Set();

function clearDuplicateTicketInFlight({ rerender = true } = {}) {
  if (!duplicateTicketInFlight.size) return;
  duplicateTicketInFlight.clear();
  if (rerender) renderTickets({ force: true, activeOnly: true });
}

function closeTicketCreateModal() {
  if (!ticketCreateModal) return;
  ticketCreateModal.hidden = true;
  resetTicketCreateParent();
  resetTicketFormFocusToggle();
  clearDuplicateTicketInFlight();
  if (ticketEditModal?.hidden && screenshotPreviewModal?.hidden) {
    document.body.classList.remove("modal-open");
  }
}

function openTicketEditor(sheetRow, options = {}) {
  if (!canEditTickets()) {
    alert("You do not have permission to edit tickets.");
    return;
  }

  const ticket = findTicketBySheetRow(sheetRow);
  if (!ticket || !ticketEditForm || !ticketEditModal) {
    alert(Number(sheetRow)
      ? "Could not find the selected ticket. Click Refresh and try again."
      : "This ticket has not been saved to Google Sheets yet, so it cannot be edited. Use Retry save on its row in Tickets.");
    return;
  }

  const rowNum = Number(ticket.sheetRow || sheetRow) || 0;
  const forceOutsideHours = Boolean(options.outsideHours)
    || (rowNum > 0 && lastOutsideHoursSheetRows.has(rowNum))
    || (isTicketOutsideHoursFilterOn() && isTicketCompleted(ticket))
    || Boolean(completionOutsideOffice(ticket))
    || isOutsideHoursMarked(ticket);
  activeEditForceOutsideHours = forceOutsideHours;

  // Retain TaskAudit closedOn from merge so outside-hours checkbox can clock-check.
  // Same ticket already open: never re-populate (remarks/refresh/subtask redraws must not
  // wipe Milestone/Start/End the user is editing — including Today clicks).
  const sameTicketOpen = Boolean(
    isTicketEditModalOpen()
    && activeEditTicket
    && (
      ticketsMatchIdentity(activeEditTicket, ticket)
      || (Number(activeEditTicket.sheetRow) > 0
        && Number(activeEditTicket.sheetRow) === Number(ticket.sheetRow))
    )
  );
  if (sameTicketOpen && !options.forceRepopulate) {
    // Keep live form dates on the backing model so Save still uses Today edits.
    let datesDirty = false;
    ["Start date", "End date", "Milestone"].forEach((fieldName) => {
      const liveValue = ticketEditForm?.elements?.[fieldName]?.value;
      if (liveValue == null) return;
      syncActiveEditTicketDateField(fieldName, liveValue);
      if (liveValue !== toInputDateValue(activeEditOriginalDates?.[fieldName] || "")) {
        markTicketEditFieldDirty(fieldName);
        datesDirty = true;
      }
    });
    if (datesDirty) stampOpenEditDirtyDatesOntoLiveTickets();
    return;
  }

  clearTicketEditDirtyState();
  activeEditOriginalDates = {
    "Start date": canonicalizeTicketDate(ticket["Start date"]) || "",
    "End date": canonicalizeTicketDate(ticket["End date"]) || "",
    Milestone: canonicalizeTicketDate(ticket.Milestone) || ""
  };

  activeEditTicket = repairTicketRecurrenceForEdit({
    ...ticket,
    closedOn: ticket.closedOn || ticket["Closed On"] || "",
    "Closed On": ticket.closedOn || ticket["Closed On"] || "",
    "Outside Hours": normalizeOutsideHoursFlag(ticket["Outside Hours"] || ticket.outsideHours)
  });
  resetTicketDeleteUi();
  resetTicketEditRaisedByTracking();
  if (ticketEditSheetRow) {
    ticketEditSheetRow.value = String(ticket.sheetRow || "");
  }
  ticketEditForm.elements.Task.value = ticket.Task || "";
  setTicketCompanyField(ticketEditForm, ticket, { manual: Boolean(normalizeTicketCompanyCode(ticket.Company)) });
  ticketEditForm.elements.Priority.value = normalizePriority(ticket.Priority);
  populateTicketEditOwnerSelect(ticket.Owner || "", getTicketAssignees(ticket));
  ticketEditForm.elements["Raised By"].value = ticket["Raised By"] || "";
  // Existing ticket Raised By is treated as set (not auto) so Task edits won't overwrite it
  // until the user clears Raised By.
  if (cleanText(ticket["Raised By"])) {
    ticketEditRaisedByTouched = true;
  }
  populateTicketEditStatusSelect(ticket);
  syncTicketTypeSelectOptions(ticketEditForm.elements.Type, {
    mode: "edit",
    currentType: ticket.Type || "Daily - Infra"
  });
  const originalOwnerCheckbox = ticketEditForm.querySelector("[name='originalOwnerBhanu']");
  if (originalOwnerCheckbox) {
    originalOwnerCheckbox.checked = isTicketOriginalOwnerBhanu(ticket);
  }
  setTicketNotesEditorContent(ticketEditNotesEditor, ticketEditNotesInput, ticket);
  // Fresh open / ticket switch only — forcePopulate bypasses the open-modal store guard.
  setDateFieldValue(ticketEditForm, "Start date", ticket["Start date"], { forcePopulate: true });
  setDateFieldValue(ticketEditForm, "End date", ticket["End date"], { forcePopulate: true });
  setDateFieldValue(ticketEditForm, "Milestone", ticket.Milestone, { forcePopulate: true });
  setRecurrenceFormState("ticketEdit", activeEditTicket);
  populateTicketEditParentContext(ticket);
  populateTicketEditApprovalNote(ticket);
  syncTicketEditFocusToggle(ticket);
  syncTicketDeleteButtonForActiveEdit();
  syncMomEditActionsVisibility();

  ticketEditModal.hidden = false;
  document.body.classList.add("modal-open");
  // Prefill after the modal is visible — some browsers drop checked state while the
  // outside-hours field is still display:none from the [hidden] attribute.
  const syncEditOutsideHours = () => {
    syncOutsideHoursFormField("edit", activeEditTicket || ticket, {
      forceOutsideHours: activeEditForceOutsideHours || forceOutsideHours
    });
  };
  syncEditOutsideHours();
  queueMicrotask(syncEditOutsideHours);
  window.requestAnimationFrame(syncEditOutsideHours);
  window.setTimeout(syncEditOutsideHours, 0);
  ticketEditForm.elements.Task.focus();
  maybeAutofillRaisedByFromTask("edit");
}

function restoreActiveEditOriginalDatesOnCancel() {
  if (!activeEditTicket || !activeEditOriginalDates || !ticketEditDirtyFields.size) return;
  const sheetRow = Number(activeEditTicket.sheetRow) || Number(ticketEditSheetRow?.value) || 0;
  if (!sheetRow && !ticketStableId(activeEditTicket)) return;
  const live = findTicketBySheetRow(sheetRow)
    || findTicketByIdentity(activeEditTicket.Task, activeEditTicket.Owner);
  if (!live) return;
  const pendingWithoutDates = normalizePendingFieldsList(
    (live.pendingFields || []).filter((field) =>
      field !== "Milestone" && field !== "Start date" && field !== "End date"
    )
  );
  try {
    updateLocalTicket(normalizeTicket({
      ...live,
      "Start date": activeEditOriginalDates["Start date"],
      "End date": activeEditOriginalDates["End date"],
      Milestone: activeEditOriginalDates.Milestone,
      pendingSheetSync: pendingWithoutDates.length ? (live.pendingSheetSync || Date.now()) : 0,
      pendingFields: pendingWithoutDates
    }), {
      allowCreate: false,
      clearPendingSync: pendingWithoutDates.length === 0,
      pendingFields: pendingWithoutDates
    });
  } catch (error) {
    console.warn("Could not restore original dates on cancel.", error);
  }
}

function closeTicketEditor() {
  closeMomPrintOptionsModal();
  if (!ticketEditModal) return;
  if (ticketEditSubmitInFlight || ticketEditDeleteInFlight) return;
  closeTicketDeleteConfirm();
  // Discard optimistic date stamps from Today clicks when the user cancels.
  restoreActiveEditOriginalDatesOnCancel();
  ticketEditModal.hidden = true;
  document.body.classList.remove("modal-open");
  ticketEditForm?.reset();
  clearTicketNotesEditor(ticketEditNotesEditor, ticketEditNotesInput);
  if (ticketEditSheetRow) ticketEditSheetRow.value = "";
  if (ticketEditParentSheetRow) ticketEditParentSheetRow.value = "";
  if (ticketEditParentContext) ticketEditParentContext.hidden = true;
  setTicketCompanyLocked(ticketEditForm, false);
  if (ticketEditApprovalNote) {
    ticketEditApprovalNote.hidden = true;
    ticketEditApprovalNote.textContent = "";
  }
  if (addSubtaskFromEditButton) addSubtaskFromEditButton.hidden = true;
  if (printMomEditButton) printMomEditButton.hidden = true;
  if (emailMomEditButton) emailMomEditButton.hidden = true;
  activeEditTicket = null;
  activeEditOriginalDates = null;
  activeEditForceOutsideHours = false;
  clearTicketEditDirtyState();
  setRecurrenceFormState("ticketEdit", null);
  resetTicketDeleteUi();
  resetTicketEditSaveUi();
  renderTickets({ activeOnly: true });
}

function ticketFromEditForm() {
  const data = new FormData(ticketEditForm);
  const sheetRow = resolveEditingSheetRow(data, activeEditTicket || {});
  const payload = normalizeTicket(applyTicketNotesToPayload({
    ...ticketFromFormData(data),
    sheetRow,
    // Never invent a Ticket ID on edit — a fresh UUID made Apps Script reject the
    // row (or older builds append a duplicate). Server assigns if the row has none.
    ticketId: ticketStableId(activeEditTicket) || "",
    lastUpdated: cleanText(activeEditTicket?.lastUpdated) || ""
  }, ticketEditNotesEditor));
  if (!canMarkOutsideOfficeHours()) {
    payload["Outside Hours"] = normalizeOutsideHoursFlag(activeEditTicket?.["Outside Hours"]);
  }
  if (!payload.Recurrence && activeEditTicket?.RecurrenceParentId) {
    payload.RecurrenceParentId = cleanText(activeEditTicket.RecurrenceParentId);
  }
  const editAssignees = getEditTicketAssignees();
  if (editAssignees.length) {
    payload.Assignees = formatAssignees(editAssignees);
    payload.Owner = primaryOwnerFromAssignees(editAssignees) || payload.Owner;
  }
  const parentCompany = companyFromParentSheetRow(
    payload.parentSheetRow || activeEditTicket?.parentSheetRow
  );
  if (parentCompany) payload.Company = parentCompany;
  return payload;
}

function syncOutsideHoursFormField(formKind = "create", ticket = null, options = {}) {
  const isEdit = formKind === "edit";
  const field = document.querySelector(isEdit ? "#ticketEditOutsideHoursField" : "#ticketFormOutsideHoursField");
  const toggle = document.querySelector(isEdit ? "#ticketEditOutsideHoursToggle" : "#ticketFormOutsideHoursToggle");
  if (!field || !toggle) return;

  const allowed = canMarkOutsideOfficeHours();
  // Always show for Admin-level / Suraj — do not wait for Status = Completed.
  field.hidden = !allowed;
  if (allowed) field.removeAttribute("hidden");
  if (!allowed) {
    toggle.checked = false;
    toggle.defaultChecked = false;
    toggle.removeAttribute("checked");
    return;
  }
  if (!ticket) return;

  // Explicit mark OR completion clock outside office hours.
  const shouldCheck = isOutsideHoursMarked(ticket)
    || Boolean(completionOutsideOffice(ticket));
  toggle.checked = shouldCheck;
  toggle.defaultChecked = shouldCheck;
  if (shouldCheck) toggle.setAttribute("checked", "checked");
  else toggle.removeAttribute("checked");
}

function onOutsideHoursToggleChange(event) {
  const toggle = event?.target;
  if (!toggle?.checked) return;
  const formElement = toggle.closest("form");
  if (!formElement) return;
  const statusField = formElement.elements?.Status;
  if (statusField && statusClass(statusField.value) !== "status-completed") {
    statusField.value = "Completed";
    statusField.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function ticketFromFormData(data, owner = "") {
  const recurrence = readRecurrenceFromFormData(data);
  // Recurring tasks always use today's date as Milestone.
  const milestone = recurrence.value
    ? getTodayDateValue()
    : data.get("Milestone");
  return {
    Task: String(data.get("Task") || "").trim(),
    Priority: normalizePriority(data.get("Priority")),
    Owner: cleanText(owner || data.get("Owner") || ""),
    Assignees: formatAssignees(data.get("Assignees") || owner || data.get("Owner") || ""),
    "Raised By": String(data.get("Raised By") || "").trim(),
    Status: data.get("Status"),
    Type: data.get("Type"),
    Company: companyFromParentSheetRow(data.get("parentSheetRow"))
      || normalizeTicketCompanyCode(data.get("Company"))
      || inferTicketCompany({
      Task: String(data.get("Task") || ""),
      Notes: String(data.get("Notes") || ""),
      "Raised By": String(data.get("Raised By") || ""),
      Type: String(data.get("Type") || "")
    }),
    "Start date": data.get("Start date"),
    "End date": data.get("End date"),
    Milestone: milestone,
    parentSheetRow: Number(data.get("parentSheetRow")) || 0,
    Recurrence: recurrence.value,
    RecurrenceNext: recurrence.next,
    RecurrenceParentId: cleanText(data.get("RecurrenceParentId") || ""),
    Notes: cleanNotesText(data.get("Notes") || ""),
    "Bhanu List": data.has("originalOwnerBhanu") ? "Bhanu" : "",
    "Outside Hours": canMarkOutsideOfficeHours() && data.has("outsideHoursMarked") ? "Yes" : ""
  };
}

const RECURRENCE_WEEKDAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const RECURRENCE_JS_DAY_TO_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const RECURRENCE_WEEKDAY_ALIASES = {
  mon: "Mon", monday: "Mon", "1": "Mon",
  tue: "Tue", tues: "Tue", tuesday: "Tue", "2": "Tue",
  wed: "Wed", wednesday: "Wed", "3": "Wed",
  thu: "Thu", thur: "Thu", thurs: "Thu", thursday: "Thu", "4": "Thu",
  fri: "Fri", friday: "Fri", "5": "Fri",
  sat: "Sat", saturday: "Sat", "6": "Sat",
  sun: "Sun", sunday: "Sun", "0": "Sun", "7": "Sun"
};

function parseRecurrenceWeekdays(raw) {
  const seen = new Set();
  const parts = String(raw || "").split(/[,|;/\s]+/);
  for (const part of parts) {
    const key = String(part || "").trim().toLowerCase();
    if (!key) continue;
    const abbr = RECURRENCE_WEEKDAY_ALIASES[key];
    if (abbr) seen.add(abbr);
  }
  return RECURRENCE_WEEKDAY_ORDER.filter((day) => seen.has(day));
}

function parseRecurrenceWeekdaysFromValue(value) {
  const text = String(value || "").trim();
  const match = text.match(/^(?:weekly|daily)\s*:\s*(.+)$/i);
  if (!match) return [];
  return parseRecurrenceWeekdays(match[1]);
}

function isWeeklyRecurrence(value) {
  const normalized = normalizeRecurrenceValue(value);
  return normalized === "Weekly" || /^Weekly:/i.test(normalized);
}

function isDailyRecurrence(value) {
  const normalized = normalizeRecurrenceValue(value);
  return normalized === "Daily" || /^Daily:/i.test(normalized);
}

function buildWeeklyRecurrenceValue(days) {
  const ordered = parseRecurrenceWeekdays(
    Array.isArray(days) ? days.join(",") : days
  );
  return ordered.length ? `Weekly:${ordered.join(",")}` : "Weekly";
}

function buildDailyRecurrenceValue(days) {
  const ordered = parseRecurrenceWeekdays(
    Array.isArray(days) ? days.join(",") : days
  );
  return ordered.length ? `Daily:${ordered.join(",")}` : "Daily";
}

function normalizeRecurrenceValue(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const lower = text.toLowerCase();
  if (lower === "daily" || lower === "day") return "Daily";
  if (lower === "weekly" || lower === "week") return "Weekly";
  if (lower === "monthly" || lower === "month") return "Monthly";
  const dailyDaysMatch = text.match(/^daily\s*:\s*(.+)$/i);
  if (dailyDaysMatch) {
    return buildDailyRecurrenceValue(dailyDaysMatch[1]);
  }
  const weeklyDaysMatch = text.match(/^weekly\s*:\s*(.+)$/i);
  if (weeklyDaysMatch) {
    return buildWeeklyRecurrenceValue(weeklyDaysMatch[1]);
  }
  const everyMatch = lower.match(/^every\s*:?\s*(\d+)\s*(d|day|days)?$/i)
    || lower.match(/^every:(\d+)$/i);
  if (everyMatch) {
    const days = Math.max(1, Math.min(365, Number(everyMatch[1]) || 0));
    return days ? `Every:${days}` : "";
  }
  if (/^\d+$/.test(text)) {
    return `Every:${Math.max(1, Math.min(365, Number(text)))}`;
  }
  return "";
}

function resolveTicketRecurrenceValue(ticket) {
  if (!ticket) return "";
  return normalizeRecurrenceValue(
    ticket.Recurrence
    || ticket.recurrence
    || ticket.Recurring
    || ticket.Repeat
    || ""
  );
}

function buildTicketIdIndex(tickets = getValidTickets()) {
  const map = new Map();
  for (const ticket of tickets) {
    const id = ticketStableId(ticket);
    if (id) map.set(id, ticket);
  }
  return map;
}

/**
 * Walk RecurrenceParentId to the series root so chain-handoff and legacy
 * children that still point at the original parent group together.
 */
function resolveRecurringSeriesRootId(ticket, byId = buildTicketIdIndex()) {
  if (!ticket) return "";
  const seen = new Set();
  let cur = ticket;
  let guard = 0;
  while (cur && guard++ < 50) {
    const parentId = cleanText(cur.RecurrenceParentId);
    if (!parentId) return ticketStableId(cur);
    if (seen.has(parentId)) return parentId;
    seen.add(parentId);
    const parent = byId.get(parentId);
    if (!parent) return parentId;
    cur = parent;
  }
  return ticketStableId(ticket);
}

function collectRecurringSeriesTickets(ticket, tickets = getValidTickets()) {
  if (!ticket) return [];
  const byId = buildTicketIdIndex(tickets);
  const rootId = resolveRecurringSeriesRootId(ticket, byId);
  const selfId = ticketStableId(ticket);
  const parentId = cleanText(ticket.RecurrenceParentId);
  if (!rootId && !selfId && !parentId && !resolveTicketRecurrenceValue(ticket)) {
    return [ticket];
  }

  return tickets.filter((entry) => {
    if (!entry || cleanText(entry.Status) === SOFT_DELETED_STATUS) return false;
    if (ticketsMatchIdentity(entry, ticket)) return true;
    const entryId = ticketStableId(entry);
    const entryParent = cleanText(entry.RecurrenceParentId);
    if (rootId && entryId === rootId) return true;
    if (rootId && entryParent === rootId) return true;
    if (selfId && entryParent === selfId) return true;
    if (parentId && (entryId === parentId || entryParent === parentId)) return true;
    if (rootId && resolveRecurringSeriesRootId(entry, byId) === rootId) return true;
    return false;
  });
}

function pickNewestRecurringSeriesHead(members) {
  const list = Array.isArray(members) ? members.filter(Boolean) : [];
  if (!list.length) return null;
  const open = list.filter((ticket) => isOpenTicket(ticket));
  const pool = (open.length ? open : list).slice();
  pool.sort((left, right) => {
    const leftStart = canonicalizeTicketDate(left["Start date"]) || "";
    const rightStart = canonicalizeTicketDate(right["Start date"]) || "";
    if (leftStart !== rightStart) return leftStart < rightStart ? 1 : -1;
    return (Number(right.sheetRow) || 0) - (Number(left.sheetRow) || 0);
  });
  return pool[0] || null;
}

function resolveSeriesRecurrenceValue(ticket) {
  const direct = resolveTicketRecurrenceValue(ticket);
  if (direct) return direct;
  if (!cleanText(ticket?.RecurrenceParentId) && !direct) return "";
  const series = collectRecurringSeriesTickets(ticket);
  for (const member of series) {
    const value = resolveTicketRecurrenceValue(member);
    if (value) return value;
  }
  return "";
}

function resolveSeriesRecurrenceNext(ticket, recurrenceValue) {
  const direct = canonicalizeTicketDate(ticket?.RecurrenceNext || "");
  if (direct) return direct;
  const series = collectRecurringSeriesTickets(ticket);
  for (const member of series) {
    const next = canonicalizeTicketDate(member?.RecurrenceNext || "");
    if (next) return next;
  }
  if (recurrenceValue) {
    return advanceRecurrenceDateValue(
      canonicalizeTicketDate(ticket?.["Start date"]) || getTodayDateValue(),
      recurrenceValue
    );
  }
  return "";
}

/**
 * Edit-open repair: newest open series member shows Recurring checked even when
 * the sheet row still has blank Recurrence (legacy spawn). Older members show
 * unchecked so only one active head is presented.
 */
function repairTicketRecurrenceForEdit(ticket) {
  if (!ticket) return ticket;
  const seriesRecurrence = resolveSeriesRecurrenceValue(ticket);
  const inSeries = Boolean(seriesRecurrence || cleanText(ticket.RecurrenceParentId));
  if (!inSeries) return ticket;

  const series = collectRecurringSeriesTickets(ticket);
  const head = pickNewestRecurringSeriesHead(series);
  const isHead = Boolean(head && ticketsMatchIdentity(head, ticket));

  if (isHead && seriesRecurrence) {
    return {
      ...ticket,
      Recurrence: seriesRecurrence,
      RecurrenceNext: resolveSeriesRecurrenceNext(ticket, seriesRecurrence),
      RecurrenceParentId: cleanText(ticket.RecurrenceParentId)
        || cleanText(head.RecurrenceParentId)
        || ""
    };
  }

  if (!isHead) {
    return {
      ...ticket,
      Recurrence: "",
      RecurrenceNext: "",
      RecurrenceParentId: cleanText(ticket.RecurrenceParentId)
        || ticketStableId(head)
        || resolveRecurringSeriesRootId(ticket)
        || ""
    };
  }

  return ticket;
}

/**
 * After saving the series head with Recurrence, clear Recurrence locally on
 * older siblings so the board does not show two Recurring badges.
 */
function clearLocalSeriesRecurrenceExcept(headTicket) {
  if (!headTicket || !resolveTicketRecurrenceValue(headTicket)) return;
  const series = collectRecurringSeriesTickets(headTicket);
  for (const member of series) {
    if (ticketsMatchIdentity(member, headTicket)) continue;
    if (!resolveTicketRecurrenceValue(member)) continue;
    // Local UI only — server clearOtherSeriesRecurrenceHeads_ owns the sheet write.
    updateLocalTicket({
      ...member,
      Recurrence: "",
      RecurrenceNext: ""
    }, { allowCreate: false, clearPendingSync: true });
  }
}

function isDailyCategoryType(typeValue) {
  return /^daily\b/i.test(String(typeValue || "").trim());
}

function suggestRecurrenceIntervalFromType(typeValue) {
  return isDailyCategoryType(typeValue) ? "Daily" : "";
}

function formatRecurrenceLabel(value) {
  const normalized = normalizeRecurrenceValue(value);
  if (!normalized) return "";
  if (normalized === "Daily") return "Daily";
  if (/^Daily:/i.test(normalized)) {
    const days = parseRecurrenceWeekdaysFromValue(normalized);
    return days.length ? `Daily (${days.join(", ")})` : "Daily";
  }
  if (normalized === "Weekly") return "Weekly";
  if (/^Weekly:/i.test(normalized)) {
    const days = parseRecurrenceWeekdaysFromValue(normalized);
    return days.length ? `Weekly (${days.join(", ")})` : "Weekly";
  }
  if (normalized === "Monthly") return "Monthly";
  if (/^Every:\d+$/i.test(normalized)) {
    const days = normalized.split(":")[1];
    return `Every ${days} day${days === "1" ? "" : "s"}`;
  }
  return normalized;
}

function isRecurringTemplateTicket(ticket) {
  return Boolean(resolveTicketRecurrenceValue(ticket));
}

function advanceRecurrenceDateValue(dateValue, recurrence) {
  const normalized = normalizeRecurrenceValue(recurrence);
  const parsed = parseTicketDate(dateValue) || new Date();
  const next = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  const weekdays = parseRecurrenceWeekdaysFromValue(normalized);
  // Daily:Mon,Tue and Weekly:Mon,Tue both spawn on the next selected weekday.
  if (weekdays.length) {
    for (let offset = 1; offset <= 7; offset += 1) {
      const candidate = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + offset);
      const abbr = RECURRENCE_JS_DAY_TO_ABBR[candidate.getDay()];
      if (weekdays.includes(abbr)) {
        const year = candidate.getFullYear();
        const month = String(candidate.getMonth() + 1).padStart(2, "0");
        const day = String(candidate.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }
    }
  }
  if (normalized === "Daily") next.setDate(next.getDate() + 1);
  else if (isWeeklyRecurrence(normalized)) next.setDate(next.getDate() + 7);
  else if (normalized === "Monthly") next.setMonth(next.getMonth() + 1);
  else if (/^Every:\d+$/i.test(normalized)) {
    next.setDate(next.getDate() + Math.max(1, Number(normalized.split(":")[1]) || 1));
  } else {
    next.setDate(next.getDate() + 1);
  }
  const year = next.getFullYear();
  const month = String(next.getMonth() + 1).padStart(2, "0");
  const day = String(next.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readRecurrenceDaysFromForm(prefixOrForm) {
  const root = typeof prefixOrForm === "string"
    ? document.querySelector(`#${prefixOrForm}RecurrenceDaysWrap`)
    : prefixOrForm;
  if (!root) return [];
  return Array.from(root.querySelectorAll('input[name="RecurrenceDays"]:checked'))
    .map((input) => input.value);
}

function setRecurrenceDayChips(prefix, days) {
  const wrap = document.querySelector(`#${prefix}RecurrenceDaysWrap`);
  if (!wrap) return;
  const selected = new Set(parseRecurrenceWeekdays(
    Array.isArray(days) ? days.join(",") : days
  ));
  wrap.querySelectorAll('input[name="RecurrenceDays"]').forEach((input) => {
    input.checked = selected.has(input.value);
  });
}

function readRecurrenceFromFormData(data) {
  const enabled = data.has("recurringEnabled")
    || String(data.get("recurringEnabled") || "") === "1"
    || String(data.get("recurringEnabled") || "").toLowerCase() === "on";
  if (!enabled) {
    return { value: "", next: "" };
  }
  const interval = String(data.get("RecurrenceInterval") || "Weekly").trim();
  const selectedDays = parseRecurrenceWeekdays(
    data.getAll ? data.getAll("RecurrenceDays") : []
  );
  let value = "";
  if (interval === "Custom") {
    const days = Math.max(1, Math.min(365, Number(data.get("RecurrenceCustomDays")) || 14));
    value = `Every:${days}`;
  } else if (interval === "Weekly") {
    value = buildWeeklyRecurrenceValue(selectedDays);
  } else if (interval === "Daily") {
    // No days → true every-day Daily; with days → Daily:Mon,Tue weekday schedule.
    value = buildDailyRecurrenceValue(selectedDays);
  } else {
    value = normalizeRecurrenceValue(interval);
  }
  if (!value) return { value: "", next: "" };
  // This ticket is already the occurrence for its start day. Next must be after
  // that day so a save does not ask Apps Script to append a second open copy.
  const startKey = canonicalizeTicketDate(data.get("Start date") || "") || getTodayDateValue();
  const existingNext = canonicalizeTicketDate(data.get("RecurrenceNext") || "")
    || canonicalizeTicketDate(activeEditTicket?.RecurrenceNext || "");
  const computedNext = advanceRecurrenceDateValue(startKey, value);
  let next = existingNext && existingNext > startKey ? existingNext : computedNext;
  const weekdays = parseRecurrenceWeekdaysFromValue(value);
  if (weekdays.length) {
    const parsedNext = parseTicketDate(next);
    const nextAbbr = parsedNext ? RECURRENCE_JS_DAY_TO_ABBR[parsedNext.getDay()] : "";
    if (!nextAbbr || !weekdays.includes(nextAbbr) || next <= startKey) {
      next = computedNext;
    }
  }
  return { value, next };
}

function setRecurrenceFormState(prefix, ticket = null) {
  const toggle = document.querySelector(`#${prefix}RecurringToggle`);
  const controls = document.querySelector(`#${prefix}RecurrenceControls`);
  const interval = document.querySelector(`#${prefix}RecurrenceInterval`);
  const customWrap = document.querySelector(`#${prefix}RecurrenceCustomWrap`);
  const customDays = document.querySelector(`#${prefix}RecurrenceCustomDays`);
  const daysWrap = document.querySelector(`#${prefix}RecurrenceDaysWrap`);
  if (!toggle || !controls || !interval) return;

  // Empty Recurrence + RecurrenceParentId: resolve interval from series in memory
  // (newest open head only) so the checkbox shows checked; save then persists it.
  const source = prefix === "ticketEdit" && ticket
    ? repairTicketRecurrenceForEdit(ticket)
    : ticket;
  const recurrence = resolveTicketRecurrenceValue(source);
  const isGeneratedChild = Boolean(cleanText(source?.RecurrenceParentId || ticket?.RecurrenceParentId));
  const enabled = Boolean(recurrence);
  toggle.checked = enabled;
  controls.hidden = !enabled;
  if (prefix === "ticketEdit" && source && activeEditTicket && ticketsMatchIdentity(activeEditTicket, source)) {
    activeEditTicket.Recurrence = source.Recurrence || "";
    activeEditTicket.RecurrenceNext = source.RecurrenceNext || "";
    if (cleanText(source.RecurrenceParentId)) {
      activeEditTicket.RecurrenceParentId = cleanText(source.RecurrenceParentId);
    }
  }

  if (/^Every:\d+$/i.test(recurrence)) {
    interval.value = "Custom";
    if (customDays) customDays.value = String(Number(recurrence.split(":")[1]) || 14);
    setRecurrenceDayChips(prefix, []);
  } else if (isDailyRecurrence(recurrence)) {
    interval.value = "Daily";
    setRecurrenceDayChips(prefix, parseRecurrenceWeekdaysFromValue(recurrence));
  } else if (isWeeklyRecurrence(recurrence)) {
    interval.value = "Weekly";
    setRecurrenceDayChips(prefix, parseRecurrenceWeekdaysFromValue(recurrence));
  } else if (recurrence === "Monthly") {
    interval.value = "Monthly";
    setRecurrenceDayChips(prefix, []);
  } else if (!enabled) {
    interval.value = "Weekly";
    setRecurrenceDayChips(prefix, []);
  }

  if (customWrap) {
    customWrap.hidden = !enabled || interval.value !== "Custom";
  }
  if (daysWrap) {
    daysWrap.hidden = !enabled || (interval.value !== "Weekly" && interval.value !== "Daily");
  }

  const nextInput = document.querySelector(`#${prefix}RecurrenceNext`);
  if (nextInput) {
    nextInput.value = canonicalizeTicketDate(source?.RecurrenceNext || ticket?.RecurrenceNext || "") || "";
  }
  const parentInput = document.querySelector(`#${prefix}RecurrenceParentId`);
  if (parentInput) {
    parentInput.value = cleanText(source?.RecurrenceParentId || ticket?.RecurrenceParentId || "");
  }

  const instanceHint = document.querySelector(`#${prefix}RecurrenceInstanceHint`);
  if (instanceHint) {
    // Show discontinue guidance when this row is (or was) part of a series.
    instanceHint.hidden = !(enabled || isGeneratedChild);
  }
  const typeHint = document.querySelector(`#${prefix}RecurrenceTypeHint`);
  if (typeHint) {
    typeHint.hidden = enabled || isGeneratedChild;
  }
}

function syncRecurrenceFormVisibility(prefix) {
  const toggle = document.querySelector(`#${prefix}RecurringToggle`);
  const controls = document.querySelector(`#${prefix}RecurrenceControls`);
  const interval = document.querySelector(`#${prefix}RecurrenceInterval`);
  const customWrap = document.querySelector(`#${prefix}RecurrenceCustomWrap`);
  const daysWrap = document.querySelector(`#${prefix}RecurrenceDaysWrap`);
  if (!toggle || !controls) return;

  if (toggle.checked && interval) {
    // First enable: prefer Daily when the ticket Type is a Daily-* category.
    const form = toggle.closest("form");
    const typeValue = form?.elements?.Type?.value || activeEditTicket?.Type || "";
    const suggested = suggestRecurrenceIntervalFromType(typeValue);
    if (suggested && (interval.value === "Weekly" || !interval.value)) {
      interval.value = suggested;
    }
  }

  controls.hidden = !toggle.checked;
  if (customWrap && interval) {
    customWrap.hidden = !toggle.checked || interval.value !== "Custom";
  }
  if (daysWrap && interval) {
    daysWrap.hidden = !toggle.checked
      || (interval.value !== "Weekly" && interval.value !== "Daily");
  }
}

function bindRecurrenceFormControls(prefix) {
  const toggle = document.querySelector(`#${prefix}RecurringToggle`);
  const interval = document.querySelector(`#${prefix}RecurrenceInterval`);
  toggle?.addEventListener("change", () => syncRecurrenceFormVisibility(prefix));
  interval?.addEventListener("change", () => syncRecurrenceFormVisibility(prefix));
}

function coalesceSyncValue(...values) {
  for (const value of values) {
    const text = String(value ?? "").trim();
    if (text) return text;
  }
  return "";
}

function applyTicketSyncResult(sheetRow, result = {}, expected = {}, options = {}) {
  const ticket = findTicketBySheetRow(sheetRow) || (ticketStableId(expected)
    ? getValidTickets().find((entry) => ticketStableId(entry) === ticketStableId(expected))
    : null);
  if (!ticket) return;

  if (result.conflict || result.stale) {
    setStatus("error", result.error || "Ticket was updated elsewhere — refresh and try again.");
  }

  // A newer local Save landed while this request was in flight. Its own request is
  // queued behind this one; never copy this older payload back over it.
  const requestStartedAt = Number(options.requestStartedAt) || 0;
  if (requestStartedAt && Number(ticket.pendingSheetSync) > requestStartedAt) {
    updateLocalTicket({
      ...ticket,
      ticketId: cleanText(result.ticketId) || ticketStableId(ticket) || ticketStableId(expected),
      lastUpdated: cleanText(result.lastUpdated) || cleanText(ticket.lastUpdated)
    }, {
      keepPendingSync: true,
      pendingFields: ticket.pendingFields || []
    });
    return;
  }

  const notes = result.notes !== undefined ? String(result.notes).trim() : ticket.Notes;
  const sheetLinks = extractDriveLinksFromNotes({ Notes: notes, Remarks: notes });
  const localScreenshots = getTicketScreenshots(ticket);
  const localDataUrls = localScreenshots.filter(isDataImageUrl);
  let notesHtml = ticket.NotesHtml;

  if (sheetLinks.length) {
    const existingParts = ticket.NotesHtml ? parseNotesHtmlParts(ticket.NotesHtml) : { text: "", textHtml: "", attachments: [] };
    const localRemarks = stripScreenshotMetadata(ticket.Notes || ticket.Remarks || notes || "");
    const existingRich = String(existingParts.textHtml || "");
    const textHtml = (existingRich && /<s[\s>]/i.test(existingRich))
      ? existingRich
      : (notesTextHasStrikeMarkdown(localRemarks)
        ? notesStrikeMarkdownToHtml(localRemarks)
        : (existingRich || (localRemarks ? notesStrikeMarkdownToHtml(localRemarks) : "")));
    const attachments = dedupeNoteAttachments([
      ...existingParts.attachments,
      ...sheetLinks.map((url) => ({ src: url, driveUrl: url })),
      ...localDataUrls.map((url) => ({ src: url, driveUrl: "" }))
    ]);
    notesHtml = buildNotesHtmlFromParts(
      { text: localRemarks || notes, textHtml },
      attachments
    );
  }

  const hasExpectedUpdate = Boolean(expected.sheetRow) || Boolean(ticketStableId(expected));
  const milestone = hasExpectedUpdate
    ? String(expected.Milestone ?? "").trim()
    : coalesceSyncValue(result.milestone, ticket.Milestone);
  const startDate = hasExpectedUpdate
    ? String(expected["Start date"] ?? "").trim()
    : coalesceSyncValue(result.startDate, ticket["Start date"]);
  const endDate = hasExpectedUpdate
    ? String(expected["End date"] ?? "").trim()
    : coalesceSyncValue(result.endDate, ticket["End date"]);

  const syncedStatus = reconcileSyncedTicketStatus(ticket, result, expected);
  const serverLastUpdated = cleanText(result.lastUpdated) || cleanText(ticket.lastUpdated);

  // Prefer the values we just saved for every core field. Ack payloads can omit or
  // echo stale columns; refresh merge clears pending once the GET catches up.
  const nextTicket = normalizeTicket({
    ...ticket,
    ...expected,
    Priority: expected.Priority ?? ticket.Priority,
    Owner: expected.Owner ?? ticket.Owner,
    Assignees: expected.Assignees ?? ticket.Assignees ?? expected.Owner ?? ticket.Owner,
    "Raised By": expected["Raised By"] ?? ticket["Raised By"],
    Type: expected.Type ?? ticket.Type,
    Company: expected.Company ?? ticket.Company,
    "Bhanu List": expected["Bhanu List"] ?? ticket["Bhanu List"],
    "Outside Hours": Object.prototype.hasOwnProperty.call(expected, "Outside Hours")
      ? normalizeOutsideHoursFlag(expected["Outside Hours"])
      : normalizeOutsideHoursFlag(ticket["Outside Hours"]),
    parentSheetRow: expected.parentSheetRow ?? ticket.parentSheetRow,
    Recurrence: Object.prototype.hasOwnProperty.call(expected, "Recurrence")
      ? normalizeRecurrenceValue(expected.Recurrence)
      : resolveTicketRecurrenceValue(ticket),
    RecurrenceNext: Object.prototype.hasOwnProperty.call(expected, "RecurrenceNext")
      ? canonicalizeTicketDate(expected.RecurrenceNext || "")
      : coalesceSyncValue(result.recurrenceNext, ticket.RecurrenceNext),
    RecurrenceParentId: Object.prototype.hasOwnProperty.call(expected, "RecurrenceParentId")
      ? cleanText(expected.RecurrenceParentId)
      : coalesceSyncValue(result.recurrenceParentId, ticket.RecurrenceParentId),
    Status: syncedStatus,
    Milestone: milestone,
    "Start date": startDate,
    "End date": endDate,
    Notes: hasExpectedUpdate
      ? String(expected.Notes ?? expected.Remarks ?? ticket.Notes ?? "")
      : (notes || ticket.Notes),
    Remarks: hasExpectedUpdate
      ? String(expected.Remarks ?? expected.Notes ?? ticket.Remarks ?? "")
      : (notes || ticket.Remarks),
    NotesHtml: notesHtml,
    ticketId: cleanText(result.ticketId) || ticketStableId(ticket) || ticketStableId(expected),
    sheetRow: Number(result.sheetRow) || Number(sheetRow) || ticket.sheetRow,
    lastUpdated: serverLastUpdated,
    closedOn: isTicketCompleted({ Status: syncedStatus })
      ? (completionTimestampHasTime(result.closedOn)
        ? cleanText(result.closedOn)
        : (completionTimestampHasTime(expected.closedOn)
          ? cleanText(expected.closedOn)
          : (completionTimestampHasTime(ticket.closedOn) ? cleanText(ticket.closedOn) : "")))
      : ""
  });

  // If Drive returned links, fold them into local notes without dropping pending edits.
  if (sheetLinks.length && hasExpectedUpdate) {
    const merged = mergeDriveLinksIntoLocalNotes(nextTicket, notes);
    if (merged) {
      nextTicket.Notes = merged.notes;
      nextTicket.Remarks = merged.notes;
      nextTicket.NotesHtml = merged.notesHtml || nextTicket.NotesHtml;
    }
  } else if (sheetLinks.length && !hasExpectedUpdate) {
    nextTicket.Notes = notes || nextTicket.Notes;
    nextTicket.Remarks = notes || nextTicket.Remarks;
  }

  const trackedPending = normalizePendingFieldsList(
    expected.pendingFields?.length
      ? expected.pendingFields
      : (ticket.pendingFields?.length
        ? ticket.pendingFields
        : diffPendingTicketFields(ticket, { ...ticket, ...expected, Status: syncedStatus }))
  );

  // Never clear pending from the ack alone — the ack echoes our write and a concurrent
  // stale GET would otherwise snap every field back. mergeTicketFromSheet clears
  // per-field pending once the sheet GET matches.
  updateLocalTicket({
    ...nextTicket,
    pendingFields: trackedPending
  }, {
    clearPendingSync: trackedPending.length === 0,
    keepPendingSync: trackedPending.length > 0,
    pendingFields: trackedPending
  });
}

function mergeDriveLinksIntoLocalNotes(ticket, notesText) {
  const links = extractDriveLinksFromNotes({ Notes: notesText, Remarks: notesText });
  if (!links.length) return null;
  const localRemarks = stripScreenshotMetadata(ticket.Notes || ticket.Remarks || "");
  const existingParts = ticket.NotesHtml ? parseNotesHtmlParts(ticket.NotesHtml) : { text: "", textHtml: "" };
  const linkBlock = links
    .map((url, index) => `Screenshot ${index + 1}: ${url}`)
    .join("\n");
  const mergedText = localRemarks ? `${localRemarks}\n${linkBlock}` : linkBlock;
  const existingRich = String(existingParts.textHtml || "");
  const textHtml = (existingRich && /<s[\s>]/i.test(existingRich))
    ? existingRich
    : (notesTextHasStrikeMarkdown(localRemarks)
      ? notesStrikeMarkdownToHtml(localRemarks)
      : (existingRich || (localRemarks ? notesStrikeMarkdownToHtml(localRemarks) : "")));
  const notesHtml = buildNotesHtmlFromParts(
    {
      text: mergedText,
      textHtml
    },
    links.map((url) => ({ src: url, driveUrl: url }))
  );
  return { notes: mergedText, notesHtml };
}

/**
 * Apply parent Notes after a sub-task completion append. Unlike applyDriveLinks,
 * plain remark text (no Drive URLs) must still update the parent locally without
 * forcing a full-sheet refresh that can race a pending parent Milestone.
 */
function applyParentSubtaskRemarkLocally(sheetRow, notesText) {
  const notes = String(notesText || "").trim();
  if (!notes) return;
  const ticket = findTicketBySheetRow(sheetRow);
  if (!ticket) return;

  const sheetLinks = extractDriveLinksFromNotes({ Notes: notes, Remarks: notes });
  if (sheetLinks.length) {
    applyDriveLinksToLocalTicket(sheetRow, notes);
    return;
  }

  const pendingFields = normalizePendingFieldsList(ticket.pendingFields || []);
  const keepPending = pendingFields.length > 0 || Number(ticket.pendingSheetSync) > 0;
  updateLocalTicket(normalizeTicket({
    ...ticket,
    Notes: notes,
    Remarks: notes,
    NotesHtml: ticket.NotesHtml
      ? buildNotesHtmlFromParts(
        { text: stripScreenshotMetadata(notes), textHtml: escapeHtml(stripScreenshotMetadata(notes)).replace(/\n/g, "<br>") },
        parseNotesHtmlParts(ticket.NotesHtml).attachments || []
      )
      : buildNotesHtmlFromParts({ text: stripScreenshotMetadata(notes), textHtml: "" }, [])
  }), {
    clearPendingSync: !keepPending,
    keepPendingSync: keepPending,
    pendingFields: pendingFields
  });
}

function applyDriveLinksToLocalTicket(sheetRow, notesText) {
  const notes = String(notesText || "").trim();
  if (!notes || !extractDriveLinksFromNotes({ Notes: notes, Remarks: notes }).length) {
    return;
  }

  const ticket = findTicketBySheetRow(sheetRow);
  if (!ticket) return;

  const localRemarks = normalizeNotesForCompare(ticket);
  const remoteRemarks = normalizeNotesForCompare({ Notes: notes, Remarks: notes });
  const remarksDiverge = Boolean(localRemarks) && Boolean(remoteRemarks) && localRemarks !== remoteRemarks;
  const pending = Number(ticket.pendingSheetSync) || 0;

  if (remarksDiverge || pending > 0) {
    const merged = mergeDriveLinksIntoLocalNotes(ticket, notes);
    if (!merged) return;
    updateLocalTicket(normalizeTicket({
      ...ticket,
      Notes: merged.notes,
      Remarks: merged.notes,
      NotesHtml: merged.notesHtml || ticket.NotesHtml
    }), {
      keepPendingSync: true,
      pendingFields: normalizePendingFieldsList([
        ...(ticket.pendingFields || []),
        ...(pending > 0 ? [] : ["Notes"])
      ])
    });
    return;
  }

  // No in-flight edits — adopt Drive links from sheet without touching other fields.
  updateLocalTicket(normalizeTicket({
    ...ticket,
    Notes: notes,
    Remarks: notes,
    NotesHtml: buildNotesHtmlFromDriveLinks({ Notes: notes, Remarks: notes })
  }), { keepPendingSync: true, pendingFields: ticket.pendingFields || [] });
}

function truncateForLog(text, max = 240) {
  const value = String(text ?? "");
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function looksLikeHtmlResponse(text) {
  const head = String(text || "").trim().slice(0, 120).toLowerCase();
  // Prefer strong document markers. Avoid bare "<div" — that false-positived
  // non-HTML gateway text in the past. "<pre" is kept because Google error
  // pages often wrap messages that way when JSON is missing.
  return head.startsWith("<!doctype")
    || head.startsWith("<html")
    || head.startsWith("<head")
    || head.startsWith("<body")
    || head.startsWith("<pre");
}

function classifyAppsScriptNonJsonResponse(text) {
  const raw = String(text || "");
  if (/accounts\.google\.com|sign in to continue|authorization needed|access denied/i.test(raw)) {
    return "auth";
  }
  if (/exceeded maximum execution time|script function .* timed out|Service invoked too many times/i.test(raw)) {
    return "timeout";
  }
  if (looksLikeHtmlResponse(raw)) return "html";
  return "unknown";
}

function tryParseJsonText(candidate) {
  try {
    return { ok: true, value: JSON.parse(candidate) };
  } catch {
    return { ok: false };
  }
}

function isAppsScriptResponseShape(parsed) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
  if (typeof parsed.ok === "boolean") return true;
  if (Number(parsed.sheetRow) > 0) return true;
  if (Array.isArray(parsed.results)) return true;
  if (Array.isArray(parsed.tickets)) return true;
  if (typeof parsed.notes === "string" && parsed.notes.length) return true;
  if (Number(parsed.uploadedCount) > 0) return true;
  if (Number(parsed.count) > 0) return true;
  return false;
}

function sheetSyncStatusesEquivalent(expectedStatus, remoteStatus) {
  const expected = cleanText(expectedStatus);
  const remote = cleanText(remoteStatus);
  if (!expected || expected === remote) return true;
  if (/^completed$/i.test(expected) && /^pending approval$/i.test(remote)) return true;
  if (/^pending approval$/i.test(expected) && /^completed$/i.test(remote)) return false;
  return false;
}

function ticketSaveAppearsOnSheet(expected, remote) {
  if (!expected || !remote) return false;

  const expectedTask = cleanText(expected.Task || expected.identityTask);
  const remoteTask = cleanText(remote.Task);
  if (expectedTask && remoteTask && expectedTask !== remoteTask) return false;

  const expectedOwner = cleanText(expected.Owner || expected.identityOwner);
  const remoteOwner = cleanText(remote.Owner);
  if (expectedOwner && remoteOwner && expectedOwner !== remoteOwner) return false;

  const expectedStatus = cleanText(expected.Status || expected.expectedStatus);
  if (expectedStatus && !sheetSyncStatusesEquivalent(expectedStatus, remote.Status)) return false;

  const expectedRow = Number(expected.sheetRow) || 0;
  const remoteRow = Number(remote.sheetRow) || 0;
  // Same sheet row is necessary but not sufficient when we explicitly changed dates —
  // a timeout after a failed/partial write used to look "saved" while Milestone stayed old.
  const expectedMilestone = canonicalizeTicketDate(expected.Milestone || "");
  const expectedStart = canonicalizeTicketDate(expected["Start date"] || "");
  const expectedEnd = canonicalizeTicketDate(expected["End date"] || "");
  if (expectedMilestone && !ticketDatesMatch(expectedMilestone, remote.Milestone)) {
    return false;
  }
  if (expectedStart && !ticketDatesMatch(expectedStart, remote["Start date"])) {
    return false;
  }
  if (expectedEnd && !ticketDatesMatch(expectedEnd, remote["End date"])) {
    return false;
  }
  if (expectedRow >= 2 && expectedRow === remoteRow) {
    return true;
  }

  const comparableFields = ["Priority", "Type", "Milestone", "Start date", "End date", "Bhanu List"];
  let compared = 0;
  let matched = 0;
  comparableFields.forEach((field) => {
    const expectedValue = cleanText(expected[field]);
    if (!expectedValue) return;
    compared += 1;
    const remoteValue = cleanText(remote[field]);
    const datesMatch = (field === "Milestone" || field === "Start date" || field === "End date")
      ? ticketDatesMatch(expected[field], remote[field])
      : remoteValue === expectedValue;
    if (datesMatch) matched += 1;
  });

  // Lite compact refresh omits Notes — never fail reconcile on missing notes.
  const notesOmitted = Boolean(remote.notesOmitted);
  const expectedNotes = notesOmitted ? "" : normalizeNotesForCompare(expected);
  if (expectedNotes) {
    compared += 1;
    const remoteNotes = normalizeNotesForCompare(remote);
    if (remoteNotes === expectedNotes
      || remoteNotes.includes(expectedNotes)
      || expectedNotes.includes(remoteNotes)) {
      matched += 1;
    }
  }

  if (!compared) {
    return Boolean(cleanText(remote.Task) && cleanText(remote.Owner));
  }
  return matched >= Math.max(1, compared - 1);
}

function remoteTicketFromPayload(payload) {
  if (!payload || typeof payload !== "object") return null;
  if (Array.isArray(payload.tickets) && payload.tickets.length === 1) {
    return payload.tickets[0];
  }
  if (cleanText(payload.Task) || Number(payload.sheetRow) > 0) {
    return payload;
  }
  return null;
}

function buildReconciledSyncResult(remote, payload, expectedTicket = null) {
  const source = expectedTicket || remoteTicketFromPayload(payload) || {};
  return {
    ok: true,
    reconciled: true,
    sheetRow: Number(remote.sheetRow) || Number(payload?.sheetRow) || 0,
    notes: String(remote.Notes || remote.Remarks || "").trim(),
    milestone: remote.Milestone || source.Milestone || "",
    startDate: remote["Start date"] || source["Start date"] || "",
    endDate: remote["End date"] || source["End date"] || "",
    status: remote.Status || source.Status || "",
    ticketId: ticketStableId(remote) || ticketStableId(source) || "",
    lastUpdated: cleanText(remote.lastUpdated) || cleanText(source.lastUpdated) || "",
    uploadedCount: Number(payload?.attachments?.length) || 0
  };
}

async function reconcileAmbiguousSheetSave(payload, expectedTicket = null) {
  if (!SHEET_WEB_APP_URL || !payload) return null;

  const action = String(payload.action || "").trim();
  const isTicketWrite = action === "updateTicket"
    || action === "uploadAttachments"
    || action === "createTickets"
    || (!action && (cleanText(payload.Task) || Number(payload.sheetRow) > 0));
  if (!isTicketWrite) return null;

  try {
    // Brief pause so Sheets sees the just-written row after an HTML/timeout response.
    await sleepMs(700);
    const remotePayload = await fetchTicketsViaHttp(22000, { lite: true });
    const notesOmitted = Boolean(remotePayload?.notesOmitted || remotePayload?.lite);
    const remoteTickets = (Array.isArray(remotePayload?.tickets) ? remotePayload.tickets : [])
      .map((ticket) => (notesOmitted ? { ...ticket, notesOmitted: true } : ticket));
    if (!remoteTickets.length) return null;

    if (action === "createTickets" && Array.isArray(payload.tickets)) {
      const results = payload.tickets.map((ticket) => {
        const remote = remoteTickets.find((entry) => {
          const submissionId = cleanText(ticket.submissionId);
          if (submissionId && cleanText(entry.submissionId) === submissionId) return true;
          const ticketId = ticketStableId(ticket);
          if (ticketId && ticketStableId(entry) === ticketId) return true;
          return ticketIdentityKey(entry) === ticketIdentityKey(ticket);
        });
        if (!remote || !ticketSaveAppearsOnSheet(ticket, remote)) {
          return { ok: false };
        }
        return buildReconciledSyncResult(remote, { tickets: [ticket] }, ticket);
      });
      const successCount = results.filter((item) => item.ok !== false).length;
      if (!successCount) return null;
      return {
        ok: true,
        reconciled: true,
        count: successCount,
        results
      };
    }

    const expected = expectedTicket || remoteTicketFromPayload(payload);
    if (!expected) return null;

    const sheetRow = Number(expected.sheetRow || payload.sheetRow) || 0;
    let remote = sheetRow
      ? remoteTickets.find((entry) => Number(entry.sheetRow) === sheetRow)
      : null;

    if (!remote) {
      const ticketId = ticketStableId(expected);
      if (ticketId) {
        remote = remoteTickets.find((entry) => ticketStableId(entry) === ticketId) || null;
      }
    }
    if (!remote) {
      remote = remoteTickets.find((entry) => ticketIdentityKey(entry) === ticketIdentityKey(expected)) || null;
    }
    if (!remote || !ticketSaveAppearsOnSheet(expected, remote)) return null;

    return buildReconciledSyncResult(remote, payload, expected);
  } catch (error) {
    console.warn("Ambiguous sheet save reconciliation failed:", error);
    return null;
  }
}

/**
 * Apps Script should return JSON via ContentService, but Google sometimes
 * answers with HTML/JS error pages. Never let a raw SyntaxError bubble to alert().
 */
function parseAppsScriptResponseText(text, options = {}) {
  const raw = String(text ?? "").replace(/^\uFEFF/, "").trim();

  if (!raw) {
    const error = new Error("Empty response from Apps Script. Ticket may still be saved — click Refresh.");
    error.sheetSyncParseError = true;
    error.sheetSyncRetryable = true;
    throw error;
  }

  // Rare gateway / legacy tokens
  if (/^(ok|success|true)$/i.test(raw)) {
    return { ok: true, assumedOk: true };
  }

  let parsed = tryParseJsonText(raw);
  if (parsed.ok && isAppsScriptResponseShape(parsed.value)) return parsed.value;

  // Tolerate callback(...) JSONP envelopes (same soft-parse path as auth users sync).
  const jsonpMatch = raw.match(/^[a-zA-Z_$][\w$]*\s*\(\s*([\s\S]*)\s\)\s*;?\s*$/);
  if (jsonpMatch) {
    parsed = tryParseJsonText(jsonpMatch[1]);
    if (parsed.ok && isAppsScriptResponseShape(parsed.value)) return parsed.value;
  }

  // Prefer a real JSON object that includes the "ok" key.
  const okObjectMatch = raw.match(/\{\s*"ok"\s*:[\s\S]*\}/);
  if (okObjectMatch) {
    parsed = tryParseJsonText(okObjectMatch[0]);
    if (parsed.ok && isAppsScriptResponseShape(parsed.value)) return parsed.value;
  }

  // Last resort: first {...} blob — still fully try/caught (never throw SyntaxError).
  const braceMatch = raw.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    parsed = tryParseJsonText(braceMatch[0]);
    if (parsed.ok && isAppsScriptResponseShape(parsed.value)) return parsed.value;
  }

  console.error("Apps Script non-JSON response:", truncateForLog(raw));
  const kind = classifyAppsScriptNonJsonResponse(raw);
  let message;
  if (kind === "auth") {
    message = "Sheet sync needs Apps Script authorization. Redeploy the web app (Anyone) and try again.";
  } else if (kind === "timeout") {
    message = "Sheet sync timed out. The save may still have gone through — click Refresh to confirm.";
  } else if (kind === "html") {
    message = "Sheet sync returned an HTML error page. The save may still have gone through — click Refresh to confirm.";
  } else if (options.httpStatus && Number(options.httpStatus) >= 500) {
    message = `Sheet sync server error (HTTP ${options.httpStatus}). Your changes may still be saved — click Refresh.`;
  } else {
    message = "Could not read a response from Apps Script. Your changes may still be saved — click Refresh.";
  }
  const error = new Error(message);
  error.sheetSyncParseError = true;
  error.sheetSyncRetryable = kind === "html" || kind === "timeout" || kind === "unknown";
  error.sheetSyncResponseKind = kind;
  throw error;
}

function isSheetSyncResponseParseError(error) {
  if (!error) return false;
  if (error.sheetSyncParseError === true) return true;
  if (error.name === "SyntaxError") return true;
  const raw = String(error.message || error || "");
  return /Unexpected token|Unterminated string|Expected property name|is not valid JSON/i.test(raw);
}

function shouldRetryAmbiguousSheetResponse(error, attempt) {
  if (attempt > 2) return false;
  if (error?.sheetSyncRetryable === true) return true;
  const raw = String(error?.message || error || "");
  return /HTML error page|timed out|Empty response|Could not read a response|HTTP 5\d\d/i.test(raw);
}

function friendlySheetSyncError(error) {
  const raw = String(error?.message || error || "").trim();
  if (!raw) return "Saved locally, but sync failed";
  if (/authorization|redeploy the web app/i.test(raw)) {
    return raw;
  }
  if (isSheetSyncResponseParseError(error) || /HTML error page|timed out|Empty response|Could not read a response/i.test(raw)) {
    return "Saved locally, but sheet sync response was unclear. Click Refresh on the Tickets tab to confirm.";
  }
  if (/busy|lock|temporarily locked|try again shortly/i.test(raw)) {
    return "Sheet sync was temporarily locked after several retries. Your edits are saved locally — click Save again.";
  }
  return raw;
}

function isSheetBusyError(error) {
  return /busy|lock|temporarily locked|try again shortly/i.test(String(error?.message || error || ""));
}

function sleepMs(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function postToSheetWithResponse(payload, options = {}) {
  let body;
  try {
    body = JSON.stringify(payload);
  } catch (error) {
    console.error("Ticket payload stringify failed:", error);
    throw new Error("Could not prepare ticket data for sync (invalid notes or attachments).");
  }

  const maxAttempts = Number(options.retries) > 0 ? Number(options.retries) : BUSY_RETRY_ATTEMPTS;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let parsed = null;
    try {
      const response = await fetch(SHEET_WEB_APP_URL, {
        method: "POST",
        redirect: "follow",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body
      });

      const text = await response.text();
      if (!response.ok && !String(text || "").trim()) {
        const httpError = new Error(`Sheet sync HTTP ${response.status}. Your changes may still be saved — click Refresh.`);
        httpError.sheetSyncParseError = true;
        httpError.sheetSyncRetryable = Number(response.status) >= 500;
        throw httpError;
      }

      parsed = parseAppsScriptResponseText(text, { httpStatus: response.status });
    } catch (error) {
      if (isSheetSyncResponseParseError(error)) {
        if (shouldRetryAmbiguousSheetResponse(error, attempt) && attempt < maxAttempts) {
          const retryAfter = BUSY_RETRY_DELAY_MS * attempt;
          if (typeof options.onBusy === "function") {
            options.onBusy(attempt, maxAttempts, retryAfter);
          } else {
            setStatus("", `Sheet sync unclear — retrying (${attempt}/${maxAttempts - 1})…`);
          }
          await sleepMs(retryAfter);
          continue;
        }
        const reconciled = await reconcileAmbiguousSheetSave(payload, options.expectedTicket);
        if (reconciled?.ok) {
          if (reconciled.reconciled) {
            setStatus("online", "Ticket saved — confirmed on sheet after an unclear response");
          }
          return reconciled;
        }
      }
      throw error;
    }

    if (parsed?.busy || /busy|lock timed out|could not obtain lock|temporarily locked/i.test(String(parsed?.error || ""))) {
      lastError = new Error(parsed?.error || "Sheet sync is temporarily locked.");
      if (attempt < maxAttempts) {
        const retryAfter = Number(parsed?.retryAfterMs) > 0
          ? Number(parsed.retryAfterMs)
          : BUSY_RETRY_DELAY_MS * attempt;
        if (typeof options.onBusy === "function") {
          options.onBusy(attempt, maxAttempts, retryAfter);
        } else {
          setStatus("", `Sheet sync busy — retrying (${attempt}/${maxAttempts - 1})…`);
        }
        await sleepMs(retryAfter);
        continue;
      }
      throw lastError;
    }

    if (parsed?.assumedOk && options.expectedTicket) {
      const reconciled = await reconcileAmbiguousSheetSave(payload, options.expectedTicket);
      if (reconciled?.ok) return reconciled;
    }

    return parsed;
  }

  throw lastError || new Error("Sheet sync failed.");
}

function updateLocalTicket(updatedTicket, options = {}) {
  const targetRow = Number(updatedTicket.sheetRow) || 0;
  const targetId = ticketStableId(updatedTicket);
  let matched = false;
  const previousTicket = readTickets().map(normalizeTicket).find((ticket) => {
    const sameRow = targetRow && Number(ticket.sheetRow) === targetRow;
    const sameTicketId = targetId && ticketStableId(ticket) === targetId;
    return sameRow || sameTicketId
      || (!targetRow && !targetId && ticketsMatchIdentity(ticket, updatedTicket) && !Number(ticket.sheetRow));
  }) || null;

  const tickets = readTickets().map((ticket) => {
    const sameRow = targetRow && Number(ticket.sheetRow) === targetRow;
    const sameTicketId = targetId && ticketStableId(ticket) === targetId;
    // Prefer stable sheetRow / ticketId. Never fan out by Task||Owner alone (rename hazard).
    const shouldUpdate = sameRow || sameTicketId
      || (!targetRow && !targetId && ticketsMatchIdentity(ticket, updatedTicket) && !Number(ticket.sheetRow));
    if (!shouldUpdate) return ticket;
    matched = true;

    let pendingSheetSync = Date.now();
    if (options.clearPendingSync) pendingSheetSync = 0;
    // keepPendingSync must not invent pending on a clean row: a pending row with no
    // field list gets replayed to the sheet by the retry loop.
    else if (options.keepPendingSync) pendingSheetSync = Number(ticket.pendingSheetSync) || 0;

    let pendingFields = [];
    if (options.clearPendingSync) {
      pendingFields = [];
    } else if (options.pendingFields) {
      pendingFields = normalizePendingFieldsList(options.pendingFields);
    } else if (options.keepPendingSync) {
      pendingFields = normalizePendingFieldsList(
        updatedTicket.pendingFields?.length ? updatedTicket.pendingFields : ticket.pendingFields
      );
    } else {
      const changed = diffPendingTicketFields(ticket, updatedTicket);
      pendingFields = normalizePendingFieldsList([
        ...(ticket.pendingFields || []),
        ...changed,
        ...(updatedTicket.pendingFields || [])
      ]);
    }

    if (!options.clearPendingSync && pendingFields.length && !pendingSheetSync) {
      pendingSheetSync = Date.now();
    }

    return normalizeTicket({
      ...ticket,
      ...updatedTicket,
      // Keep an existing local/server id; only invent when this row truly has none.
      ticketId: targetId || ticketStableId(ticket) || ticketStableId(updatedTicket) || "",
      pendingSheetSync,
      pendingFields: pendingSheetSync ? pendingFields : []
    });
  });

  if (!matched) {
    // Edit/save paths must never silently create a local clone (that later syncs as a new sheet row).
    if (options.allowCreate === false) {
      throw new Error("Could not find the ticket to update locally. Click Refresh, then try again.");
    }
    if (cleanText(updatedTicket.Task)) {
      tickets.push(normalizeTicket({
        ...updatedTicket,
        ticketId: targetId || createTicketId(),
        pendingSheetSync: options.clearPendingSync ? 0 : Date.now(),
        pendingFields: options.clearPendingSync
          ? []
          : normalizePendingFieldsList(
            options.pendingFields?.length
              ? options.pendingFields
              : (updatedTicket.pendingFields?.length ? updatedTicket.pendingFields : PENDING_SYNC_FIELD_KEYS)
          )
      }));
    }
  }

  writeTickets(tickets);
  if (
    isTicketCompleted(updatedTicket)
    && previousTicket
    && !isTicketCompleted(previousTicket)
  ) {
    collapseLocalOpenRecurringTwinsAfterComplete(updatedTicket);
  }
}

/**
 * Completing one recurring copy must not leave another Not started row for the
 * same series. The series Recurrence stays on the completed head so the next
 * scheduled day can spawn.
 */
function collapseLocalOpenRecurringTwinsAfterComplete(completedTicket) {
  if (!completedTicket) return;
  const tickets = readTickets().map(normalizeTicket);
  const seriesLinked = Boolean(
    resolveTicketRecurrenceValue(completedTicket)
    || cleanText(completedTicket.RecurrenceParentId)
    || listHasRecurringSeriesSibling(completedTicket, tickets)
  );
  if (!seriesLinked) return;

  const members = collectRecurringSeriesTickets(completedTicket, tickets);
  const looseMembers = tickets.filter((entry) => (
    entry
    && cleanText(entry.Status) !== SOFT_DELETED_STATUS
    && recurringLooseTaskKey(entry) === recurringLooseTaskKey(completedTicket)
    && recurringLooseOwnerKey(entry) === recurringLooseOwnerKey(completedTicket)
    && recurringLooseTypeKey(entry) === recurringLooseTypeKey(completedTicket)
    && (resolveTicketRecurrenceValue(entry) || cleanText(entry.RecurrenceParentId)
      || listHasRecurringSeriesSibling(entry, tickets))
  ));
  const pool = [];
  const seen = new Set();
  for (const member of members.concat(looseMembers)) {
    const key = ticketStableId(member) || `row:${Number(member.sheetRow) || 0}`;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    pool.push(member);
  }

  let recurrence = resolveTicketRecurrenceValue(completedTicket);
  let recurrenceNext = canonicalizeTicketDate(completedTicket.RecurrenceNext) || cleanText(completedTicket.RecurrenceNext);
  let priority = cleanText(completedTicket.Priority);
  const completedId = ticketStableId(completedTicket);
  const completedRow = Number(completedTicket.sheetRow) || 0;

  const nextTickets = tickets.map((ticket) => {
    const sameCompleted = (completedId && ticketStableId(ticket) === completedId)
      || (completedRow && Number(ticket.sheetRow) === completedRow);
    if (sameCompleted) {
      if (!priority && cleanText(ticket.Priority)) priority = cleanText(ticket.Priority);
      return ticket;
    }
    const inPool = pool.some((member) => ticketsMatchIdentity(member, ticket)
      || (ticketStableId(member) && ticketStableId(member) === ticketStableId(ticket)));
    if (!inPool) return ticket;
    if (cleanText(ticket.Status) === SOFT_DELETED_STATUS) return ticket;
    if (isTicketCompleted(ticket)) return ticket;
    if (!recurrence && resolveTicketRecurrenceValue(ticket)) {
      recurrence = resolveTicketRecurrenceValue(ticket);
      recurrenceNext = canonicalizeTicketDate(ticket.RecurrenceNext) || cleanText(ticket.RecurrenceNext);
    }
    if (!priority && cleanText(ticket.Priority)) priority = cleanText(ticket.Priority);
    return normalizeTicket({
      ...ticket,
      Status: SOFT_DELETED_STATUS,
      Recurrence: "",
      RecurrenceNext: "",
      pendingSheetSync: Date.now(),
      pendingFields: ["Status"]
    });
  }).map((ticket) => {
    const sameCompleted = (completedId && ticketStableId(ticket) === completedId)
      || (completedRow && Number(ticket.sheetRow) === completedRow);
    if (!sameCompleted) return ticket;
    const patch = { ...ticket };
    if (recurrence && !resolveTicketRecurrenceValue(ticket)) {
      patch.Recurrence = recurrence;
      if (recurrenceNext) patch.RecurrenceNext = recurrenceNext;
    }
    if (priority && !cleanText(ticket.Priority)) patch.Priority = priority;
    return normalizeTicket(patch);
  });

  writeTickets(nextTickets);
}

function removeLocalTicket(sheetRow) {
  const tickets = readTickets().filter((ticket) => Number(ticket.sheetRow) !== Number(sheetRow));
  writeTickets(tickets);
}

function removeLocalTicketByIdentity(task, owner) {
  const tickets = readTickets().filter((ticket) => ticketIdentityKey(ticket) !== `${cleanText(task)}||${cleanText(owner)}`);
  writeTickets(tickets);
}

async function deleteTicketFromSheet(sheetRow, task = "", owner = "") {
  if (!SHEET_WEB_APP_URL) {
    return { synced: false };
  }

  const identity = rowIdentityFields(
    { Task: task, Owner: owner, identityTask: task, identityOwner: owner },
    activeEditTicket
  );
  const result = await postToSheetWithResponse({
    action: "deleteTicket",
    sheetRow: Number(sheetRow),
    Task: task,
    Owner: owner,
    ticketId: ticketStableId(activeEditTicket || {}) || undefined,
    identityTask: identity.identityTask,
    identityOwner: identity.identityOwner
  });

  if (!result?.ok) {
    throw new Error(result?.error || "Ticket delete failed.");
  }

  return { synced: true, ...result };
}

function resetTicketEditSaveUi() {
  const saveButton = ticketEditSaveButton || ticketEditForm?.querySelector('button[type="submit"]');
  if (!saveButton) return;
  saveButton.disabled = false;
  saveButton.classList.remove("is-saving", "is-loading");
  saveButton.textContent = "Save Changes";
}

function setTicketEditBusyState({ saving = false, deleting = false } = {}) {
  const busy = saving || deleting;
  const saveButton = ticketEditSaveButton || ticketEditForm?.querySelector('button[type="submit"]');

  if (saveButton) {
    saveButton.disabled = busy;
    saveButton.classList.toggle("is-saving", saving);
    if (saving) {
      saveButton.textContent = "Saving…";
    } else if (!deleting) {
      saveButton.textContent = "Save Changes";
      saveButton.classList.remove("is-saving", "is-loading");
    }
  }

  if (deleteTicketEditButton) {
    const canDelete = canDeleteTicket(activeEditTicket || {});
    deleteTicketEditButton.hidden = !canDelete;
    deleteTicketEditButton.disabled = busy || !canDelete;
    deleteTicketEditButton.classList.toggle("is-deleting", deleting);
    deleteTicketEditButton.textContent = deleting ? "Deleting…" : "Delete Task";
  }

  if (cancelTicketEditButton) cancelTicketEditButton.disabled = busy;
  if (closeTicketEditButton) closeTicketEditButton.disabled = busy;
  if (addSubtaskFromEditButton) addSubtaskFromEditButton.disabled = busy;
  if (printMomEditButton) printMomEditButton.disabled = busy;
  if (emailMomEditButton) emailMomEditButton.disabled = busy;
  if (confirmDeleteTicketButton) {
    confirmDeleteTicketButton.disabled = busy;
    confirmDeleteTicketButton.classList.toggle("is-deleting", deleting);
    confirmDeleteTicketButton.textContent = deleting ? "Deleting…" : "Yes, delete";
  }
  if (cancelDeleteTicketButton) cancelDeleteTicketButton.disabled = busy;
  if (closeTicketDeleteConfirmButton) closeTicketDeleteConfirmButton.disabled = busy;
}

function syncTicketDeleteButtonForActiveEdit() {
  if (!deleteTicketEditButton) return;
  const canDelete = canDeleteTicket(activeEditTicket || {});
  deleteTicketEditButton.hidden = !canDelete;
  deleteTicketEditButton.disabled = !canDelete || ticketEditDeleteInFlight || ticketEditSubmitInFlight;
  deleteTicketEditButton.classList.remove("is-deleting");
  deleteTicketEditButton.textContent = "Delete Task";
}

function resetTicketDeleteUi() {
  closeTicketDeleteConfirm();
  syncTicketDeleteButtonForActiveEdit();
  if (confirmDeleteTicketButton) {
    confirmDeleteTicketButton.disabled = false;
    confirmDeleteTicketButton.classList.remove("is-deleting");
    confirmDeleteTicketButton.textContent = "Yes, delete";
  }
  if (cancelDeleteTicketButton) cancelDeleteTicketButton.disabled = false;
  if (closeTicketDeleteConfirmButton) closeTicketDeleteConfirmButton.disabled = false;
  if (ticketDeleteError) {
    ticketDeleteError.hidden = true;
    ticketDeleteError.textContent = "";
  }
}

function showTicketDeleteError(message) {
  if (!ticketDeleteError) {
    alert(message);
    return;
  }
  ticketDeleteError.textContent = message;
  ticketDeleteError.hidden = false;
}

function openTicketDeleteConfirm(label) {
  if (!ticketDeleteConfirmModal) return false;
  const taskLabel = String(label || "this task").trim() || "this task";
  if (ticketDeleteConfirmTitle) {
    ticketDeleteConfirmTitle.textContent = "Delete this task permanently?";
  }
  if (ticketDeleteConfirmText) {
    ticketDeleteConfirmText.textContent = `Delete "${taskLabel}" permanently? This cannot be undone.`;
  }
  if (ticketDeleteError) ticketDeleteError.hidden = true;
  ticketDeleteConfirmModal.hidden = false;
  document.body.classList.add("modal-open");
  confirmDeleteTicketButton?.focus();
  return true;
}

function closeTicketDeleteConfirm() {
  if (!ticketDeleteConfirmModal || ticketDeleteConfirmModal.hidden) return;
  if (ticketEditDeleteInFlight) return;
  ticketDeleteConfirmModal.hidden = true;
  if (confirmDeleteTicketButton) {
    confirmDeleteTicketButton.disabled = false;
    confirmDeleteTicketButton.classList.remove("is-deleting");
    confirmDeleteTicketButton.textContent = "Yes, delete";
  }
  if (cancelDeleteTicketButton) cancelDeleteTicketButton.disabled = false;
  if (closeTicketDeleteConfirmButton) closeTicketDeleteConfirmButton.disabled = false;
}

function requestTicketDelete() {
  if (!canEditTickets()) {
    showTicketDeleteError("You do not have permission to delete tickets.");
    return;
  }
  if (!ticketEditForm || ticketEditDeleteInFlight || ticketEditSubmitInFlight) return;

  const sourceTicket = activeEditTicket || {};
  if (!canDeleteTicket(sourceTicket)) {
    showTicketDeleteError("Only Admin-level users can delete SAP or Infra project tasks.");
    return;
  }
  const label = String(sourceTicket.Task || ticketEditForm.elements.Task?.value || "this task").trim() || "this task";

  if (openTicketDeleteConfirm(label)) return;
  executeTicketDelete();
}

async function executeTicketDelete() {
  if (!canEditTickets()) {
    showTicketDeleteError("You do not have permission to delete tickets.");
    return;
  }
  if (!ticketEditForm || ticketEditDeleteInFlight || ticketEditSubmitInFlight) return;

  const sourceTicket = activeEditTicket || {};
  if (!canDeleteTicket(sourceTicket)) {
    showTicketDeleteError("Only Admin-level users can delete SAP or Infra project tasks.");
    return;
  }
  const data = new FormData(ticketEditForm);
  const task = String(sourceTicket.Task || data.get("Task") || "").trim();
  const owner = cleanText(sourceTicket.Owner || data.get("Owner") || "");
  let sheetRow = Number(sourceTicket.sheetRow) || resolveEditingSheetRow(data, sourceTicket);

  ticketEditDeleteInFlight = true;
  setTicketEditBusyState({ deleting: true });
  if (ticketDeleteError) ticketDeleteError.hidden = true;

  try {
    if (!sheetRow && task) {
      setStatus("", "Locating task row...");
      sheetRow = await ensureTicketSheetRow({ Task: task, Owner: owner, sheetRow: 0 });
    }

    if (!sheetRow) {
      removeLocalTicketByIdentity(task, owner);
      ticketEditDeleteInFlight = false;
      setTicketEditBusyState();
      resetTicketDeleteUi();
      closeTicketEditor();
      renderTickets();
      setStatus("ok", "Task removed locally");
      return;
    }

    setStatus("", "Deleting task...");
    await deleteTicketFromSheet(sheetRow, task, owner);
    markDeletedTicketTombstone({
      sheetRow,
      task,
      owner,
      ticketId: ticketStableId(activeEditTicket || {})
    });
    removeLocalTicket(sheetRow);
    removeLocalTicketByIdentity(task, owner);
    ticketEditDeleteInFlight = false;
    setTicketEditBusyState();
    resetTicketDeleteUi();
    closeTicketEditor();
    await refreshFromSheet({ skipScreenshotSync: true, force: true });
    setStatus("online", "Task deleted");
    renderTickets();
  } catch (error) {
    const message = friendlySheetSyncError(error);
    showTicketDeleteError(`${message} Click Refresh on the Tickets tab, then try again.`);
    setStatus("error", "Delete failed — task kept");
    ticketEditDeleteInFlight = false;
    setTicketEditBusyState();
    closeTicketDeleteConfirm();
    console.error(error);
  }
}

async function deleteCurrentTicket() {
  requestTicketDelete();
}

const ticketUpdateChains = new Map();

function findLiveLocalTicket(ticket) {
  const row = Number(ticket?.sheetRow) || 0;
  const id = ticketStableId(ticket || {});
  return (row && findTicketBySheetRow(row))
    || (id ? getValidTickets().find((entry) => ticketStableId(entry) === id) : null)
    || null;
}

function resolveTicketChangedFields(ticket) {
  const live = findLiveLocalTicket(ticket);
  return normalizePendingFieldsList([
    ...(Array.isArray(ticket?.pendingFields) ? ticket.pendingFields : []),
    ...(Array.isArray(live?.pendingFields) ? live.pendingFields : [])
  ]);
}

/**
 * Updates for one sheet row go out strictly in order, so an older payload can never
 * land on the sheet after a newer one from this tab.
 */
function sendTicketUpdateToSheet(ticket, options = {}) {
  const sheetRow = Number(ticket?.sheetRow) || 0;
  if (!SHEET_WEB_APP_URL || sheetRow < 2) {
    return sendTicketUpdateToSheetNow(ticket, options);
  }
  const previous = ticketUpdateChains.get(sheetRow) || Promise.resolve();
  const run = previous.catch(() => {}).then(() => sendTicketUpdateToSheetNow(ticket, options));
  ticketUpdateChains.set(sheetRow, run);
  const release = () => {
    if (ticketUpdateChains.get(sheetRow) === run) ticketUpdateChains.delete(sheetRow);
  };
  run.then(release, release);
  return run;
}

async function sendTicketUpdateToSheetNow(inputTicket, options = {}) {
  if (!SHEET_WEB_APP_URL) {
    setStatus("", "Saved locally. Sync update is unavailable.");
    return { synced: false };
  }

  let ticket = inputTicket;
  // Prefer the live local row for every update (not only retries). A snapshot taken
  // before a newer Milestone Today click must not win the sheet write — and a stale
  // live row must not overwrite a fresher caller snapshot either.
  const live = findLiveLocalTicket(inputTicket);
  if (options.useLiveLocal) {
    if (!live || !isPendingSheetUpdateTicket(live) || !normalizePendingFieldsList(live.pendingFields).length) {
      return { synced: true, skipped: true };
    }
    ticket = live;
  } else if (live && isPendingSheetUpdateTicket(live) && normalizePendingFieldsList(live.pendingFields).length) {
    // Local save already landed — send that row (includes Latest Milestone / Notes).
    ticket = normalizeTicket({
      ...live,
      expectedStatus: inputTicket.expectedStatus || live.expectedStatus,
      lastKnownStatus: inputTicket.lastKnownStatus || live.lastKnownStatus,
      pendingFields: normalizePendingFieldsList([
        ...(Array.isArray(live.pendingFields) ? live.pendingFields : []),
        ...(Array.isArray(inputTicket.pendingFields) ? inputTicket.pendingFields : [])
      ])
    });
  } else if (live) {
    ticket = normalizeTicket({
      ...live,
      ...inputTicket,
      sheetRow: Number(inputTicket.sheetRow) || Number(live.sheetRow) || 0,
      ticketId: ticketStableId(inputTicket) || ticketStableId(live)
    });
  }

  const sheetRow = Number(ticket.sheetRow) || 0;
  if (sheetRow < 2) {
    throw new Error("Cannot update ticket without a sheet row. Click Refresh, then try again.");
  }

  const changedFields = resolveTicketChangedFields(ticket);
  // Never send a field-less updateTicket: Apps Script treats that as a full-row write
  // and a stale local Milestone/Status/Notes snapshot will clobber the sheet.
  if (!changedFields.length && options.allowEmptyChangedFields !== true) {
    return { synced: true, skipped: true, reason: "no-changed-fields" };
  }

  const requestStartedAt = Date.now();
  const payload = buildTicketSheetPayload(ticket, {
    deferAttachments: true,
    forceUpdate: true,
    changedFields
  });
  if (payload.action !== "updateTicket" || Number(payload.sheetRow) < 2) {
    throw new Error("Refusing to sync an edit as a create. Click Refresh, then try again.");
  }

  const result = await postToSheetWithResponse(payload, {
    expectedTicket: ticket,
    onBusy(attempt, maxAttempts) {
      setStatus("", `Sheet sync busy — retrying (${attempt}/${maxAttempts - 1})…`);
    }
  });
  if (!result?.ok) {
    if (result?.conflict || result?.stale) {
      throw new Error(result?.error || "Ticket was updated elsewhere. Refresh and try again.");
    }
    throw new Error(result?.error || "Ticket update failed.");
  }

  if (result?.ok && (ticket.sheetRow || ticketStableId(ticket))) {
    applyTicketSyncResult(ticket.sheetRow, result, ticket, { requestStartedAt });
    // Sheet ack can claim success from an in-memory row while Milestone cell stayed old.
    // Keep / restore pending Milestone until a later GET (or retry) confirms the date.
    const expectedMilestone = canonicalizeTicketDate(ticket.Milestone || "");
    const ackMilestone = canonicalizeTicketDate(result.milestone || "");
    const milestoneFailed = Boolean(expectedMilestone)
      && (result.datesPersisted === false || (ackMilestone && !ticketDatesMatch(ackMilestone, expectedMilestone)));
    if (milestoneFailed) {
      const liveAfter = findTicketBySheetRow(Number(ticket.sheetRow) || 0) || ticket;
      updateLocalTicket(normalizeTicket({
        ...liveAfter,
        Milestone: expectedMilestone,
        pendingSheetSync: Date.now(),
        pendingFields: normalizePendingFieldsList([
          ...(liveAfter.pendingFields || []),
          "Milestone"
        ])
      }), {
        pendingFields: normalizePendingFieldsList([
          ...(liveAfter.pendingFields || []),
          "Milestone"
        ])
      });
      scheduleUnsyncedTicketRetry(2500);
    }
  } else if (result.notes && ticket.sheetRow) {
    applyDriveLinksToLocalTicket(ticket.sheetRow, result.notes);
  }

  // Completion approval removed — never surface Pending Approval / manager-email status.
  setStatus("online", result.uploadedCount
    ? "Screenshot saved to Google Drive"
    : (result.parentRemarkAppended ? "Sub-task completed — parent task updated" : "Ticket updated"));

  // Prefer local parent-notes ack over a blocking full-sheet refresh after save.
  // Parent append must not require Drive links — applyDriveLinks no-ops on plain remarks
  // and a follow-up refresh was re-merging the parent while Milestone was still pending.
  if (result.parentRemarkAppended) {
    const parentRow = Number(result.parentSheetRow) || 0;
    if (parentRow && result.parentNotes) {
      applyParentSubtaskRemarkLocally(parentRow, result.parentNotes);
    } else if (parentRow) {
      // Notes-only parent bump already landed on the sheet; skip full refresh when the
      // parent itself has a pending Milestone/date edit.
      const parent = findTicketBySheetRow(parentRow);
      const parentPending = normalizePendingFieldsList(parent?.pendingFields || []);
      const parentHasDatePending = parentPending.some((field) =>
        field === "Milestone" || field === "Start date" || field === "End date"
      );
      if (!parentHasDatePending) {
        window.setTimeout(() => {
          refreshFromSheet({ skipScreenshotSync: true, silent: true, lite: true }).catch(() => {});
        }, 1200);
      }
    }
  }

  lastSheetRefreshAt = Date.now();
  return { synced: true, ...result };
}

function formatLocalDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayDateValue() {
  return formatLocalDateValue(startOfTodayDate());
}

function getTomorrowDateValue() {
  const tomorrow = startOfTodayDate();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return formatLocalDateValue(tomorrow);
}

/** Next day for M-button advance; Sunday is off so skip to Monday. */
function getNextMilestoneAdvanceDateValue() {
  const next = startOfTodayDate();
  next.setDate(next.getDate() + 1);
  if (next.getDay() === 0) {
    next.setDate(next.getDate() + 1);
  }
  return formatLocalDateValue(next);
}

function milestoneAdvanceTargetLabel(dateValue) {
  if (dateValue === getTodayDateValue()) return "today";
  if (dateValue === getTomorrowDateValue()) return "tomorrow";
  const parts = String(dateValue || "").split("-").map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleDateString(undefined, { weekday: "long" });
  }
  return String(dateValue || "");
}

function isMilestoneTomorrow(ticket) {
  const date = parseTicketDate(getEffectiveMilestone(ticket));
  if (!date) return false;
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  const tomorrow = startOfTodayDate();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return day.getTime() === tomorrow.getTime();
}

const milestoneActionInFlight = new Set();

function milestoneActionKey(ticketOrRow) {
  if (ticketOrRow && typeof ticketOrRow === "object") {
    const row = Number(ticketOrRow.sheetRow);
    if (row) return `row:${row}`;
    return `id:${ticketIdentityKey(ticketOrRow)}`;
  }
  const row = Number(ticketOrRow);
  return row ? `row:${row}` : `row:${ticketOrRow}`;
}

function syncOpenTicketEditorMilestone(ticket, nextMilestone) {
  if (!isTicketEditModalOpen() || !ticketEditForm || !activeEditTicket) return;
  if (!ticketsMatchIdentity(activeEditTicket, ticket)
    && Number(activeEditTicket.sheetRow) !== Number(ticket.sheetRow)) {
    return;
  }
  setDateFieldValue(ticketEditForm, "Milestone", nextMilestone, {
    fromUser: true,
    forcePopulate: true
  });
  markTicketEditFieldDirty("Milestone");
  syncActiveEditTicketDateField("Milestone", nextMilestone);
}

async function setTicketMilestoneFromAction(sheetRow) {
  if (!canEditTickets()) {
    alert("You do not have permission to edit tickets.");
    return;
  }

  const ticket = findTicketBySheetRow(sheetRow);
  if (!ticket) {
    alert("Could not find the selected ticket.");
    return;
  }

  const actionKey = milestoneActionKey(ticket);
  if (milestoneActionInFlight.has(actionKey)) return;
  milestoneActionInFlight.add(actionKey);

  const nextMilestone = isMilestoneToday(ticket) ? getNextMilestoneAdvanceDateValue() : getTodayDateValue();
  const label = milestoneAdvanceTargetLabel(nextMilestone);

  const assertLocalMilestone = (baseTicket = ticket) => {
    const live = findTicketBySheetRow(Number(baseTicket.sheetRow) || Number(ticket.sheetRow) || 0)
      || findTicketByIdentity(baseTicket.Task || ticket.Task, baseTicket.Owner || ticket.Owner)
      || baseTicket;
    updateLocalTicket(normalizeTicket({
      ...live,
      ...baseTicket,
      sheetRow: Number(baseTicket.sheetRow) || Number(ticket.sheetRow) || Number(live.sheetRow) || 0,
      ticketId: ticketStableId(baseTicket) || ticketStableId(live) || ticketStableId(ticket),
      Milestone: nextMilestone,
      pendingSheetSync: Date.now(),
      pendingFields: normalizePendingFieldsList([
        ...(live.pendingFields || []),
        ...(baseTicket.pendingFields || []),
        "Milestone"
      ])
    }), {
      pendingFields: normalizePendingFieldsList([
        ...(live.pendingFields || []),
        ...(baseTicket.pendingFields || []),
        "Milestone"
      ])
    });
    syncOpenTicketEditorMilestone(baseTicket, nextMilestone);
  };

  try {
    let updatedTicket = normalizeTicket({
      ...ticket,
      Milestone: nextMilestone,
      pendingSheetSync: Date.now(),
      pendingFields: ["Milestone"]
    });

    // Save locally first so the Milestone column updates immediately.
    assertLocalMilestone(updatedTicket);
    renderTickets();
    setStatus("", `Setting milestone to ${label}...`);

    if (!updatedTicket.sheetRow) {
      const ensured = await ensureTicketSheetRow(updatedTicket);
      if (!ensured) {
        setStatus("error", "Could not sync milestone — click Refresh, then try again.");
        return;
      }
      updatedTicket = normalizeTicket({
        ...updatedTicket,
        sheetRow: ensured,
        Milestone: nextMilestone,
        pendingSheetSync: Date.now(),
        pendingFields: ["Milestone"]
      });
      assertLocalMilestone(updatedTicket);
      renderTickets();
    }

    const syncPayload = {
      ...updatedTicket,
      ...rowIdentityFields(updatedTicket, ticket),
      Milestone: nextMilestone,
      pendingFields: ["Milestone"]
    };

    let result = await sendTicketUpdateToSheet(syncPayload);

    // If the sheet ack says dates did not persist (or reconcile saw the old Milestone),
    // retry once — parent SAP rows with heavy remarks often hit ambiguous/timeout replies.
    const sheetStillOld = result?.datesPersisted === false
      || (result?.milestone && !ticketDatesMatch(result.milestone, nextMilestone));
    if (sheetStillOld) {
      assertLocalMilestone(updatedTicket);
      result = await sendTicketUpdateToSheet({
        ...syncPayload,
        ...rowIdentityFields(
          findTicketBySheetRow(updatedTicket.sheetRow) || updatedTicket,
          ticket
        ),
        Milestone: nextMilestone,
        pendingFields: ["Milestone"]
      });
    }

    // Always re-assert local Milestone + pending after ack. Ack/merge races can
    // briefly echo an older sheet value; keep today until a GET confirms it.
    const saved = findTicketBySheetRow(updatedTicket.sheetRow)
      || findTicketByIdentity(updatedTicket.Task, updatedTicket.Owner);
    assertLocalMilestone(saved || updatedTicket);

    if (result?.datesPersisted === false
      || (result?.milestone && !ticketDatesMatch(result.milestone, nextMilestone))) {
      setStatus("warning", `Milestone set locally to ${label} — sheet sync still catching up`);
      scheduleUnsyncedTicketRetry(2500);
    } else {
      setStatus("online", `Milestone set to ${label} (${formatDate(nextMilestone)})`);
    }
    renderTickets();
  } catch (error) {
    setStatus("error", error?.message || "Saved locally, but milestone sync failed");
    console.error(error);
    assertLocalMilestone(findTicketBySheetRow(ticket.sheetRow) || ticket);
    scheduleUnsyncedTicketRetry(2500);
    renderTickets();
  } finally {
    milestoneActionInFlight.delete(actionKey);
    renderTickets();
  }
}

function bindTicketEditButtons(root = rows) {
  if (!root) return;
  root.querySelectorAll(".ticket-edit-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openTicketEditor(button.dataset.sheetRow, {
        outsideHours: button.dataset.outsideHours === "1"
      });
    });
  });
  root.querySelectorAll(".ticket-duplicate-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (button.classList.contains("is-syncing") || button.disabled) return;
      duplicateTicket(button.dataset.sheetRow);
    });
  });
  root.querySelectorAll(".ticket-subtask-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openSubtaskCreateModal(button.dataset.sheetRow);
    });
  });
  root.querySelectorAll(".ticket-retry-sync-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (button.disabled) return;
      retryUnsyncedTicketFromRow(button.dataset.unsyncedKey, button).catch((error) => console.error(error));
    });
  });
  root.querySelectorAll(".ticket-discard-local-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      discardUnsyncedTicketFromRow(button.dataset.unsyncedKey);
    });
  });
  root.querySelectorAll(".ticket-milestone-today-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (button.classList.contains("is-syncing")) return;
      setTicketMilestoneFromAction(button.dataset.sheetRow);
    });
  });
  root.querySelectorAll(".ticket-subtask-toggle").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const parentRow = Number(button.dataset.sheetRow);
      if (!parentRow) return;
      const panel = normalizeSubtaskCollapsePanel(button.dataset.collapsePanel || "tickets");
      const currentlyCollapsed = button.getAttribute("aria-expanded") === "false";
      const hasCompletedChild = button.dataset.hasCompletedChild === "1";
      const showingCompleted = button.dataset.showCompleted === "1";

      if (currentlyCollapsed) {
        // Expand → open children only (completed stay hidden until next click).
        setSubtaskParentCollapsed(parentRow, false, panel);
        setSessionShowCompletedSubtasks(parentRow, false, panel);
      } else if (hasCompletedChild && !showingCompleted) {
        // Partial expand → reveal completed children.
        setSessionShowCompletedSubtasks(parentRow, true, panel);
      } else {
        // Full expand (or no completed kids) → collapse all children.
        setSubtaskParentCollapsed(parentRow, true, panel);
      }
      renderTickets({ activeOnly: true, forcePanel: panel });
    });
  });
}

function duplicateStatusForCreateForm(source) {
  const status = cleanText(source?.Status);
  if (!status || isTicketCompleted(source) || isPendingApprovalStatus(status)) {
    return "Not started";
  }
  return status;
}

function setTicketCreateSelectValue(fieldName, value) {
  const field = form?.elements?.[fieldName];
  if (!field) return;
  const text = String(value ?? "").trim();
  if (!text) return;
  const option = [...field.options].find((entry) =>
    entry.value === text || entry.textContent === text
  );
  if (option) {
    field.value = option.value;
    return;
  }
  // Fall back for statuses that exist on the sheet but not on the create form.
  if (fieldName === "Status") field.value = "Not started";
}

function selectTicketFormOwners(owners = []) {
  if (!ticketFormOwnerPanel) return;
  populateTicketFormOwners();
  clearTicketFormOwners();
  const wanted = new Set(
    owners
      .map((owner) => cleanText(owner))
      .filter(isSelectableTicketOwner)
      .map((owner) => owner.toLowerCase())
  );
  if (!wanted.size) {
    updateTicketFormOwnerLabel();
    return;
  }
  ticketFormOwnerPanel.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.checked = wanted.has(String(input.value || "").trim().toLowerCase());
  });
  updateTicketFormOwnerLabel();
}

function applyTicketCreateParentFromSource(source) {
  const parentRow = Number(source?.parentSheetRow) || 0;
  if (!parentRow) {
    resetTicketCreateParent();
    updateTicketFormOwnerLabel();
    return;
  }
  const parent = getParentTicket(source) || findTicketBySheetRow(parentRow);
  if (ticketFormParentSheetRow) ticketFormParentSheetRow.value = String(parentRow);
  if (ticketCreateParentContext) ticketCreateParentContext.hidden = false;
  if (ticketCreateParentLabel) {
    ticketCreateParentLabel.textContent = parent?.Task || `Row ${parentRow}`;
  }
  if (ticketFormSubmitLabel) ticketFormSubmitLabel.textContent = "Create Sub-task";
  if (parent) applyParentCompanyToForm(form, parent, { lock: true });
}

function populateTicketCreateFormFromSource(source) {
  if (!form || !source) return;

  form.reset();
  clearTicketNotesEditor(ticketNotesEditor, ticketNotesInput);
  clearTicketFormOwners();
  resetSurajTicketCreateTracking();

  form.elements.Task.value = source.Task || "";
  setTicketCompanyField(form, source, { manual: Boolean(normalizeTicketCompanyCode(source.Company)) });
  setTicketCreateSelectValue("Priority", normalizePriority(source.Priority));
  setTicketCreateSelectValue("Status", duplicateStatusForCreateForm(source));
  if (form.elements["Raised By"]) {
    form.elements["Raised By"].value = source["Raised By"] || "";
  }
  // Non-admin duplicating SAP/Infra falls back to Daily - SAP / Daily - Infra.
  syncTicketTypeSelectOptions(form.elements.Type, {
    mode: "create",
    currentType: source.Type || "Daily - Infra"
  });
  setDateFieldValue(form, "Start date", source["Start date"]);
  if (form.elements["Start date"] && !form.elements["Start date"].value) {
    form.elements["Start date"].valueAsDate = new Date();
  }
  setDateFieldValue(form, "End date", source["End date"]);
  setDateFieldValue(form, "Milestone", source.Milestone);

  const notesText = stripPresentationTag(source.Notes || source.Remarks || "");
  const notesHtml = stripPresentationTag(String(source.NotesHtml || ""));
  setTicketNotesEditorContent(ticketNotesEditor, ticketNotesInput, {
    Notes: notesText,
    Remarks: notesText,
    NotesHtml: notesHtml
  });

  selectTicketFormOwners(getTicketAssignees(source));
  applyTicketCreateParentFromSource(source);
  const duplicateParent = getParentTicket(source);
  if (duplicateParent) applyParentCompanyToForm(form, duplicateParent, { lock: true });
  else setTicketCompanyLocked(form, false);

  // Keep Suraj auto-defaults from overwriting the copied Type/Milestone.
  ticketCreateTypeTouched = true;
  ticketCreateMilestoneTouched = true;
  if (cleanText(form?.elements?.["Raised By"]?.value)) {
    ticketCreateRaisedByTouched = true;
    ticketCreateRaisedByAutoFilled = false;
  }
  if (ownersIncludeSuraj()) {
    surajCreateDefaultsActive = true;
  }
}

/** Opens New Ticket create form prefilled from source — does not save until Submit. */
function duplicateTicket(sheetRow) {
  if (!Auth.hasPermission("createTicket")) {
    alert("You do not have permission to create tickets.");
    return;
  }
  if (!ticketCreateModal || !form) {
    alert("Could not open the new ticket form.");
    return;
  }

  const source = findTicketBySheetRow(sheetRow);
  if (!source) {
    alert("Could not find the selected ticket.");
    return;
  }

  const actionKey = milestoneActionKey(source);
  if (duplicateTicketInFlight.has(actionKey)) return;
  clearDuplicateTicketInFlight({ rerender: false });
  duplicateTicketInFlight.add(actionKey);
  renderTickets({ force: true, activeOnly: true });

  setActiveTab("tickets");
  populateTicketCreateFormFromSource(source);
  ticketCreateModal.hidden = false;
  document.body.classList.add("modal-open");
  form.elements.Task?.focus();
  setStatus("", "Review the duplicated ticket, then Submit to create it.");
}

function syncPresentationCustomRangeVisibility() {
  if (!presentationCustomRange) return;
  const showCustom = selectedPresentationPeriod === "custom";
  presentationCustomRange.hidden = !showCustom;
  presentationCustomRange.setAttribute("aria-hidden", showCustom ? "false" : "true");
}

function ticketMatchesPresentationCustomRange(ticket) {
  const fromRaw = presentationDateFrom?.value || "";
  const toRaw = presentationDateTo?.value || "";
  if (!fromRaw && !toRaw) return true;
  const from = fromRaw ? parseTicketDate(fromRaw) : null;
  const to = toRaw ? parseTicketDate(toRaw) : null;
  if (from) from.setHours(0, 0, 0, 0);
  if (to) to.setHours(23, 59, 59, 999);
  return ticketPeriodDates(ticket).some((date) => {
    const time = date.getTime();
    if (from && time < from.getTime()) return false;
    if (to && time > to.getTime()) return false;
    return true;
  });
}

function ticketMatchesPresentationPeriod(ticket) {
  if (selectedPresentationPeriod === "all") return true;
  if (selectedPresentationPeriod === "custom") return ticketMatchesPresentationCustomRange(ticket);
  return ticketRelevantInPeriod(ticket, selectedPresentationPeriod);
}

function ticketMatchesPresentationOwner(ticket) {
  if (selectedPresentationOwner === "all") return true;
  if (selectedPresentationOwner === "Bhanu") {
    return getTicketOriginalOwnerValue(ticket) === "Bhanu";
  }
  if (selectedPresentationOwner === "Suraj") {
    return ticketHasAssignee(ticket, "Suraj");
  }
  return true;
}

function ticketMatchesPresentationPriority(ticket) {
  if (selectedPresentationPriority === "all") return true;
  return normalizePriority(ticket?.Priority) === selectedPresentationPriority;
}

function getPresentationSearchQuery() {
  return cleanText(presentationSearchFilter?.value).toLowerCase();
}

function presentationSearchHaystack(ticket) {
  return [
    ticket?.Task,
    ticket?.Owner,
    ticket?.["Raised By"],
    ticket?.Type,
    getTicketRemarksText(ticket) || ticket?.Remarks || ticket?.Notes || ""
  ].join(" ").toLowerCase();
}

/** Substring match; underscores treated as spaces so "khuz" hits Task/Raised By like Khuzeima_v4. */
function presentationSearchTextMatches(text, query) {
  const raw = cleanText(text).toLowerCase();
  if (!raw || !query) return false;
  if (raw.includes(query)) return true;
  const looseText = raw.replace(/_/g, " ");
  const looseQuery = query.replace(/_/g, " ");
  return looseText.includes(looseQuery);
}

function ticketMatchesPresentationSearch(ticket, query = getPresentationSearchQuery()) {
  if (!query) return true;
  if (presentationSearchTextMatches(ticket?.Task, query)) return true;
  if (presentationSearchTextMatches(ticket?.["Raised By"], query)) return true;
  return presentationSearchTextMatches(presentationSearchHaystack(ticket), query);
}

function presentationOwnerLabel() {
  if (selectedPresentationOwner === "Bhanu") return "Bhanu";
  if (selectedPresentationOwner === "Suraj") return "Suraj";
  return "";
}

function presentationPriorityLabel() {
  if (selectedPresentationPriority === "all" || !selectedPresentationPriority) return "";
  return formatPriorityLabel(selectedPresentationPriority) || "";
}

function presentationTicketEndTimestamp(ticket) {
  const date = parseTicketDate(ticket?.["End date"]);
  return date ? date.getTime() : null;
}

function presentationTicketStartTimestamp(ticket) {
  const date = parseTicketDate(ticket?.["Start date"]);
  return date ? date.getTime() : null;
}

/** Presentation Kanban: End date desc when present; otherwise Start date asc. */
function comparePresentationTickets(a, b) {
  const aEnd = presentationTicketEndTimestamp(a);
  const bEnd = presentationTicketEndTimestamp(b);
  const aHasEnd = aEnd != null;
  const bHasEnd = bEnd != null;

  if (aHasEnd && bHasEnd) return bEnd - aEnd;
  if (aHasEnd !== bHasEnd) return aHasEnd ? -1 : 1;

  const aStart = presentationTicketStartTimestamp(a);
  const bStart = presentationTicketStartTimestamp(b);
  const aHasStart = aStart != null;
  const bHasStart = bStart != null;
  if (aHasStart && bHasStart) return aStart - bStart;
  if (aHasStart !== bHasStart) return aHasStart ? -1 : 1;
  return ticketRecentTimestamp(b) - ticketRecentTimestamp(a);
}

function getPresentationTickets(tickets = getValidTickets()) {
  // Exact Type SAP / Infra / MOM only (never Daily variants); top-level projects.
  // Type filter is applied here once; every Kanban column renders from this list.
  syncPresentationFiltersFromDom();
  const typeFilters = selectedPresentationTypes;
  const searchQuery = getPresentationSearchQuery();
  return tickets
    .filter((ticket) => isProjectTypeTicket(ticket) && !isSubtaskTicket(ticket))
    .filter((ticket) => ticketMatchesPresentationType(ticket, typeFilters))
    .filter((ticket) => ticketMatchesPresentationOwner(ticket))
    .filter((ticket) => ticketMatchesPresentationPriority(ticket))
    .filter((ticket) => ticketMatchesPresentationPeriod(ticket))
    .filter((ticket) => ticketMatchesPresentationSearch(ticket, searchQuery))
    .sort(comparePresentationTickets);
}

function renderPresentationAttachmentThumbs(ticket) {
  const screenshots = getTicketScreenshots(ticket);
  const labeledCount = ticketAttachmentLabelCount(ticket);
  const count = screenshots.length || labeledCount;
  if (!count) return "";

  // Compact control only — never inline <img> thumbs on the card (click opens lightbox).
  const previewLabel = count > 1 ? `Preview (${count})` : "Preview";
  return `
    <button
      class="screenshot-preview-btn presentation-files-chip"
      type="button"
      data-sheet-row="${ticket.sheetRow}"
      data-screenshot-index="0"
      aria-label="${escapeHtml(previewLabel)}"
      title="Preview attachments"
    ><span class="presentation-files-icon" aria-hidden="true"></span><span>${escapeHtml(previewLabel)}</span></button>
  `;
}

const PRESENTATION_LONG_PRESS_MS = 4000;
let presentationDragMoveInFlight = false;

function statusLabelForKanbanColumnId(columnId) {
  switch (String(columnId || "").trim()) {
    case "completed":
      return "Completed";
    case "progress":
      return "In progress";
    case "blocked":
      return "Blocked";
    case "approval":
      // Approval column retired — treat drops as Completed.
      return "Completed";
    case "pending":
      return "Not started";
    default:
      return "";
  }
}

function findPresentationColumnFromPoint(clientX, clientY) {
  const stack = typeof document.elementsFromPoint === "function"
    ? document.elementsFromPoint(clientX, clientY)
    : [document.elementFromPoint(clientX, clientY)].filter(Boolean);
  for (const el of stack) {
    const column = el?.closest?.(".presentation-kanban-column[data-column-id]");
    if (column) return column;
  }
  return null;
}

async function movePresentationTicketToColumn(sheetRow, columnId) {
  if (!canEditTickets() || presentationDragMoveInFlight) return;
  const nextStatus = statusLabelForKanbanColumnId(columnId);
  if (!nextStatus) return;

  const ticket = getValidTickets().find((entry) => Number(entry.sheetRow) === Number(sheetRow));
  if (!ticket) return;
  const priorStatus = cleanText(ticket.Status);
  if (priorStatus.toLowerCase() === nextStatus.toLowerCase()) return;
  if (kanbanColumnId(ticket.Status) === columnId) return;
  if (/^completed$/i.test(nextStatus) && currentUserIsJuniorOnTicket(ticket)) {
    alert(JUNIOR_COMPLETE_MESSAGE);
    return;
  }

  const withStatus = {
    ...ticket,
    Status: nextStatus,
    expectedStatus: priorStatus || nextStatus,
    lastKnownStatus: priorStatus || nextStatus,
    lastUpdated: new Date().toISOString(),
    ticketId: ticketStableId(ticket) || createTicketId()
  };
  // End Date must exist before stamping so closedOn date = End Date.
  if (/^completed$/i.test(nextStatus) && !cleanText(withStatus["End date"])) {
    withStatus["End date"] = getTodayDateValue();
  }
  const updated = stampTicketCompletion(withStatus, ticket);

  const sheetTicket = {
    ...updated,
    ...rowIdentityFields(updated, ticket)
  };
  const localTicket = stampTicketCompletion(
    applyTicketApprovalPreview(normalizeTicket(updated), ticket),
    ticket
  );
  const pendingFields = ["Status"];
  if (cleanText(localTicket["End date"]) !== cleanText(ticket["End date"])) {
    pendingFields.push("End date");
  }

  presentationDragMoveInFlight = true;
  updateLocalTicket(localTicket, { pendingFields });
  renderPresentationView();
  if (typeof renderTickets === "function") {
    try {
      renderTickets({ activeOnly: true });
    } catch (_error) {
      /* ignore non-ticket panels */
    }
  }

  try {
    await sendTicketUpdateToSheet(sheetTicket);
    const shown = cleanText(localTicket.Status) || nextStatus;
    setStatus("online", shown === nextStatus ? `Moved to ${nextStatus}` : `Moved — ${shown}`);
  } catch (error) {
    console.error(error);
    setStatus("error", "Status saved locally, but sync failed");
  } finally {
    presentationDragMoveInFlight = false;
  }
}

function bindPresentationCardDragDrop(root) {
  if (!root || !canEditTickets()) return;

  const clearColumnTargets = () => {
    root.querySelectorAll(".presentation-kanban-column.is-drop-target").forEach((column) => {
      column.classList.remove("is-drop-target");
    });
  };

  root.querySelectorAll(".presentation-card[data-sheet-row]").forEach((card) => {
    let pressTimer = null;
    let armed = false;
    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let ghost = null;
    let originColumnId = "";

    const clearPress = () => {
      if (pressTimer) {
        window.clearTimeout(pressTimer);
        pressTimer = null;
      }
      card.classList.remove("is-long-pressing");
    };

    const cleanupDrag = () => {
      const capturedId = pointerId;
      clearPress();
      armed = false;
      dragging = false;
      pointerId = null;
      originColumnId = "";
      clearColumnTargets();
      card.classList.remove("is-dragging");
      card.style.touchAction = "";
      document.body.classList.remove("presentation-card-dragging");
      if (ghost) {
        ghost.remove();
        ghost = null;
      }
      try {
        if (capturedId != null && card.hasPointerCapture?.(capturedId)) {
          card.releasePointerCapture(capturedId);
        }
      } catch (_error) {
        /* ignore */
      }
    };

    const armDrag = () => {
      if (armed || dragging) return;
      armed = true;
      dragging = true;
      card.classList.remove("is-long-pressing");
      card.classList.add("is-dragging");
      card.style.touchAction = "none";
      document.body.classList.add("presentation-card-dragging");
      if (pointerId != null) {
        try {
          card.setPointerCapture(pointerId);
        } catch (_error) {
          /* ignore */
        }
      }
      if (navigator.vibrate) {
        try {
          navigator.vibrate(30);
        } catch (_error) {
          /* ignore */
        }
      }

      ghost = card.cloneNode(true);
      ghost.classList.add("presentation-card-ghost");
      ghost.style.width = `${card.getBoundingClientRect().width}px`;
      ghost.style.left = `${lastX - 24}px`;
      ghost.style.top = `${lastY - 24}px`;
      document.body.appendChild(ghost);

      const sourceColumn = card.closest(".presentation-kanban-column[data-column-id]");
      originColumnId = sourceColumn?.dataset.columnId || "";
      setStatus("online", "Drag to a column, then release");
    };

    card.addEventListener("pointerdown", (event) => {
      if (event.button != null && event.button !== 0) return;
      if (event.target.closest("button, a, input, select, textarea, label")) return;
      if (!card.dataset.sheetRow) return;

      cleanupDrag();
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      lastX = event.clientX;
      lastY = event.clientY;
      card.classList.add("is-long-pressing");
      /* Do not capture yet — native vertical/horizontal scroll must keep working */

      pressTimer = window.setTimeout(() => {
        pressTimer = null;
        armDrag();
      }, PRESENTATION_LONG_PRESS_MS);
    });

    card.addEventListener("pointermove", (event) => {
      if (pointerId != null && event.pointerId !== pointerId) return;
      lastX = event.clientX;
      lastY = event.clientY;

      if (!dragging) {
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;
        if (Math.hypot(dx, dy) > 10) {
          clearPress();
          pointerId = null;
        }
        return;
      }

      event.preventDefault();
      if (ghost) {
        ghost.style.left = `${event.clientX - 24}px`;
        ghost.style.top = `${event.clientY - 24}px`;
      }

      clearColumnTargets();
      const column = findPresentationColumnFromPoint(event.clientX, event.clientY);
      if (column && column.dataset.columnId !== originColumnId) {
        column.classList.add("is-drop-target");
      }
    });

    const endDrag = async (event) => {
      if (pointerId != null && event.pointerId !== pointerId) return;
      const wasDragging = dragging;
      const row = Number(card.dataset.sheetRow);
      const dropX = event.clientX ?? lastX;
      const dropY = event.clientY ?? lastY;
      const dropColumn = wasDragging
        ? findPresentationColumnFromPoint(dropX, dropY)
        : null;
      const targetId = dropColumn?.dataset.columnId || "";
      cleanupDrag();

      if (!wasDragging || !row || !targetId || targetId === originColumnId) return;
      await movePresentationTicketToColumn(row, targetId);
    };

    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", () => cleanupDrag());
  });
}

function bindPresentationCardEditButtons(root) {
  if (!root || !canEditTickets()) return;
  root.querySelectorAll(".presentation-edit-chip").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openTicketEditor(button.dataset.sheetRow);
    });
  });
}

function renderPresentationCard(ticket, index) {
  const remarksHtml = getTicketRemarksRichHtml(ticket);
  const milestone = formatDate(ticket.Milestone) || "—";
  const priorityClass = normalizePriority(ticket.Priority) === "80" ? "high" : "low";
  const attachHtml = renderPresentationAttachmentThumbs(ticket);
  const idLabel = String(index + 1).padStart(2, "0");
  const editHtml = canEditTickets() && ticket.sheetRow
    ? `<button
      class="presentation-edit-chip"
      type="button"
      data-sheet-row="${ticket.sheetRow}"
      aria-label="Edit project"
      title="Edit project"
    >Edit</button>`
    : "";

  return `
    <article
      class="presentation-card ${statusClass(ticket.Status)}"
      data-sheet-row="${ticket.sheetRow}"
      data-ticket-type="${escapeHtml(cleanText(ticket.Type))}"
      title="${canEditTickets() ? "Hold 4 seconds, then drag to another column" : ""}"
    >
      <h3 class="presentation-card-title">${escapeHtml(ticket.Task || "Untitled project")}</h3>
      <div class="presentation-card-meta">
        <span class="presentation-id-chip">${idLabel}</span>
        ${ticket.Type ? `<span class="presentation-type">${escapeHtml(ticket.Type)}</span>` : ""}
        <span class="priority-pill priority-${priorityClass}">${escapeHtml(formatPriorityLabel(ticket.Priority))}</span>
        <span class="status-pill ${statusClass(ticket.Status)}">${escapeHtml(ticket.Status || "Blank")}</span>
        <span class="owner-chip">
          <span class="owner-avatar">${escapeHtml(ownerInitials(ticket.Owner))}</span>
          <span class="owner-chip-name">${escapeHtml(formatTicketAssignees(ticket) || "No owner")}</span>
        </span>
        ${editHtml}
        ${attachHtml}
      </div>
      <p class="presentation-milestone">
        <span class="presentation-milestone-line">Milestone · ${escapeHtml(milestone)}</span>
      </p>
      ${remarksHtml
        ? `<p class="presentation-card-remarks">${remarksHtml}</p>`
        : ""}
    </article>
  `;
}

function presentationCompletionTimestamp(ticket) {
  const closed = cleanText(
    ticket?.closedOnRaw || ticket?.closedOn || ticket?.["Closed On"] || ""
  );
  const closedDate = parseTicketDate(closed);
  const endKey = toInputDateValue(ticket?.["End date"]);
  let endTime = 0;
  if (endKey) {
    const end = parseTicketDate(endKey);
    if (end) {
      if (closedDate && completionTimestampHasTime(closed)) {
        end.setHours(closedDate.getHours(), closedDate.getMinutes(), closedDate.getSeconds(), 0);
      }
      endTime = end.getTime();
    }
  }
  const closedTime = closedDate ? closedDate.getTime() : 0;
  return Math.max(closedTime, endTime);
}

function comparePresentationCompletedTickets(a, b) {
  const diff = presentationCompletionTimestamp(b) - presentationCompletionTimestamp(a);
  if (diff) return diff;
  return (Number(b.sheetRow) || 0) - (Number(a.sheetRow) || 0);
}

function sortPresentationColumnTickets(tickets, columnId) {
  if (columnId === "completed") {
    return [...tickets].sort(comparePresentationCompletedTickets);
  }
  return [...tickets].sort(comparePresentationTickets);
}

let lastPresentationBoardSignature = "";
let presentationFilterDebounceTimer = 0;

function computePresentationBoardSignature(shown) {
  let body = [
    selectedPresentationTypes.join(","),
    selectedPresentationOwner,
    selectedPresentationPriority,
    selectedPresentationPeriod,
    getPresentationSearchQuery(),
    presentationDateFrom?.value || "",
    presentationDateTo?.value || "",
    shown.length
  ].join("|");
  for (let i = 0; i < shown.length; i += 1) {
    const ticket = shown[i];
    body += `|${ticket.sheetRow || ""}:${ticket.Status || ""}:${ticket.Priority || ""}:${ticket.Owner || ""}:${ticket.Task || ""}:${ticket.Milestone || ""}:${ticket.Type || ""}:${getTicketCompany(ticket)}:${ticket["End date"] || ""}:${ticket.closedOnRaw || ""}:${ticket.closedOn || ""}:${String(ticket.Notes || ticket.Remarks || "").length}:${String(ticket.NotesHtml || "").length}`;
  }
  return body;
}

function schedulePresentationViewRender(delayMs = 100) {
  if (presentationFilterDebounceTimer) {
    window.clearTimeout(presentationFilterDebounceTimer);
  }
  presentationFilterDebounceTimer = window.setTimeout(() => {
    presentationFilterDebounceTimer = 0;
    renderPresentationView();
  }, delayMs);
}

function renderPresentationView(tickets = getValidTickets()) {
  if (!presentationDeck) return;

  syncPresentationFiltersFromDom();
  if (presentationPriorityFilter && presentationPriorityFilter.value !== selectedPresentationPriority) {
    presentationPriorityFilter.value = selectedPresentationPriority;
  }

  const shown = getPresentationTickets(tickets);
  const typeLabel = !selectedPresentationTypes.length || isDefaultPresentationTypeSelection(selectedPresentationTypes)
    ? "SAP & Infra"
    : selectedPresentationTypes.length === 1
      ? selectedPresentationTypes[0]
      : selectedPresentationTypes.length === 3
        ? "SAP, Infra & MOM"
        : selectedPresentationTypes.join(", ");
  const ownerLabel = presentationOwnerLabel();
  const priorityLabel = presentationPriorityLabel();
  const searchQuery = getPresentationSearchQuery();
  const searchLabel = searchQuery ? `“${searchQuery}”` : "";
  const periodLabel = selectedPresentationPeriod === "custom"
    ? "custom range"
    : (PERFORMANCE_PERIOD_OPTIONS.find((entry) => entry.id === selectedPresentationPeriod)?.label
      || selectedPresentationPeriod);
  const filterBits = [typeLabel, ownerLabel, priorityLabel, searchLabel, periodLabel].filter(Boolean);
  const boardSignature = computePresentationBoardSignature(shown);

  if (presentationSummary) {
    presentationSummary.textContent = shown.length
      ? `${shown.length} project${shown.length === 1 ? "" : "s"} · ${filterBits.join(" · ")}`
      : `No projects match the current filters (${filterBits.join(" · ")})`;
  }

  // Filter-only churn: keep existing cards when the painted board would be identical.
  if (boardSignature === lastPresentationBoardSignature) {
    if (!shown.length && presentationDeck.querySelector(".presentation-empty")) return;
    if (shown.length && presentationDeck.classList.contains("presentation-kanban")) return;
  }
  lastPresentationBoardSignature = boardSignature;

  if (!shown.length) {
    presentationDeck.classList.remove("presentation-kanban");
    presentationDeck.innerHTML = `
      <div class="presentation-empty">
        <p class="eyebrow">Presentation</p>
        <h3>No matching presentation projects</h3>
        <p>Default view shows SAP &amp; Infra. Opt in to <strong>MOM</strong> via Type, or set a ticket’s Type to SAP / Infra / MOM on Tickets/Projects.</p>
        <div class="presentation-empty-actions">
          <button class="primary-button" type="button" data-goto-tab="tickets">Go to Tickets</button>
          <button class="secondary-button" type="button" data-goto-tab="projects">Go to Projects</button>
        </div>
      </div>
    `;
    presentationDeck.querySelectorAll("[data-goto-tab]").forEach((button) => {
      button.addEventListener("click", () => setActiveTab(button.dataset.gotoTab));
    });
    return;
  }

  const grouped = Object.fromEntries(PRESENTATION_KANBAN_COLUMNS.map((column) => [column.id, []]));
  shown.forEach((ticket) => {
    // Defensive: never let a mismatched type into any column.
    if (!ticketMatchesPresentationType(ticket, selectedPresentationTypes)) return;
    const columnId = kanbanColumnId(ticket.Status);
    if (grouped[columnId]) {
      grouped[columnId].push(ticket);
    } else {
      grouped.other.push(ticket);
    }
  });

  let slideIndex = 0;
  const visibleColumns = PRESENTATION_KANBAN_COLUMNS.filter((column) =>
    column.alwaysShow || (grouped[column.id] && grouped[column.id].length)
  );

  presentationDeck.classList.add("presentation-kanban");
  presentationDeck.innerHTML = `
    <div class="presentation-kanban-columns" role="list">
      ${visibleColumns.map((column) => {
        const columnTickets = sortPresentationColumnTickets(grouped[column.id] || [], column.id);
        const cards = columnTickets.length
          ? columnTickets.map((ticket) => {
              const card = renderPresentationCard(ticket, slideIndex);
              slideIndex += 1;
              return card;
            }).join("")
          : '<div class="presentation-kanban-empty">No projects</div>';

        return `
          <section
            class="presentation-kanban-column ${column.statusClass}"
            role="listitem"
            aria-label="${escapeHtml(column.label)}"
            data-column-id="${escapeHtml(column.id)}"
          >
            <header class="presentation-kanban-column-head">
              <h3>${escapeHtml(column.label)}</h3>
              <span class="presentation-kanban-column-count">${columnTickets.length}</span>
            </header>
            <div class="presentation-kanban-column-body">
              ${cards}
            </div>
          </section>
        `;
      }).join("")}
    </div>
  `;
  bindScreenshotPreviewButtons(presentationDeck);
  bindPresentationCardEditButtons(presentationDeck);
  bindPresentationCardDragDrop(presentationDeck);
}

function setPresentMode(enabled, { syncFullscreen = true } = {}) {
  const on = Boolean(enabled);
  const wasOn = document.body.classList.contains("present-mode");
  document.body.classList.toggle("present-mode", on);
  if (enterPresentModeButton) enterPresentModeButton.hidden = on;
  if (exitPresentModeButton) exitPresentModeButton.hidden = !on;
  // Present mode: keep Type/Time filters on the thin top row by default.
  if (on) {
    setPresentationHeroCollapsed(false, { persist: false });
  } else if (wasOn) {
    syncPresentationHeroForViewport();
  }
  if (on && getActiveTabName() !== "presentation") {
    setActiveTab("presentation", { skipRender: true });
    renderPresentationView();
  }
  if (!syncFullscreen || on === wasOn) return;
  presentModeFullscreenSync = true;
  const finish = () => {
    presentModeFullscreenSync = false;
  };
  if (on) {
    requestAppFullscreen(document.documentElement).finally(finish);
  } else {
    exitAppFullscreen().finally(finish);
  }
}

function onPresentModeFullscreenChange() {
  if (presentModeFullscreenSync) return;
  if (!getFullscreenElement() && document.body.classList.contains("present-mode")) {
    setPresentMode(false, { syncFullscreen: false });
  }
}

/* My Focus – Today's Work: a per-user, client-only sticky note. Starring a
   ticket never edits the ticket or touches the sheet; state lives in
   localStorage under tarmal-my-focus:<username>. */
const MY_FOCUS_STORAGE_PREFIX = "tarmal-my-focus:";
const MY_FOCUS_MAX_ITEMS = 100;
const MY_FOCUS_NAME_MAX = 160;
const MY_FOCUS_NOTES_MAX = 4000;
const MY_FOCUS_EDGE = 8;
const MY_FOCUS_VIEWS = ["expanded", "minimized", "closed"];

let myFocusState = null;
let myFocusKeySet = new Set();
let myFocusStorageKey = "";
let myFocusEls = null;
let myFocusNotesTimer = 0;
let myFocusMissingKeys = new Set();
let myFocusCompletedKeys = new Set();
let myFocusListSignature = "";
let myFocusSuppressBubbleClick = false;
let myFocusResizeFrame = 0;

function myFocusUserStorageKey() {
  const user = typeof Auth !== "undefined" ? Auth.currentUser?.() : null;
  const name = cleanText(user?.username || user?.name || user?.id).toLowerCase();
  return name ? `${MY_FOCUS_STORAGE_PREFIX}${name}` : "";
}

function normalizeMyFocusItems(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .filter((entry) => entry && typeof entry.k === "string" && entry.k && !seen.has(entry.k) && seen.add(entry.k))
    .slice(0, MY_FOCUS_MAX_ITEMS)
    .map((entry) => {
      const item = {
        k: entry.k,
        n: String(entry.n || "").slice(0, MY_FOCUS_NAME_MAX),
        p: entry.p === "80" ? "80" : "20",
        d: entry.d ? 1 : 0
      };
      if (item.d) item.c = entry.c === "auto" ? "auto" : "manual";
      return item;
    });
}

/** One-way sync: a Completed ticket checks its focus entry; reopening only clears an auto check. */
function applyMyFocusCompletion(entry, ticket) {
  if (!entry || !ticket) return false;
  if (isTicketCompleted(ticket)) {
    if (entry.d) return false;
    entry.d = 1;
    entry.c = "auto";
    return true;
  }
  if (entry.d && entry.c === "auto") {
    entry.d = 0;
    delete entry.c;
    return true;
  }
  return false;
}

function loadMyFocusState() {
  myFocusStorageKey = myFocusUserStorageKey();
  // First visit on a phone starts as the bubble so the note does not cover the cards.
  const firstView = window.matchMedia?.("(max-width: 768px)").matches ? "minimized" : "expanded";
  const state = { items: [], notes: "", pos: null, view: firstView, large: false, mode: false };
  if (myFocusStorageKey) {
    try {
      const parsed = JSON.parse(localStorage.getItem(myFocusStorageKey) || "null");
      if (parsed && typeof parsed === "object") {
        state.items = normalizeMyFocusItems(parsed.items);
        state.notes = String(parsed.notes || "").slice(0, MY_FOCUS_NOTES_MAX);
        const right = Number(parsed.pos?.r);
        const bottom = Number(parsed.pos?.b);
        state.pos = Number.isFinite(right) && Number.isFinite(bottom) ? { r: right, b: bottom } : null;
        state.view = MY_FOCUS_VIEWS.includes(parsed.view) ? parsed.view : state.view;
        state.large = Boolean(parsed.large);
        state.mode = Boolean(parsed.mode);
      }
    } catch (error) {
      console.warn("Could not read My Focus state.", error);
    }
  }
  myFocusKeySet = new Set(state.items.map((entry) => entry.k));
  return state;
}

function getMyFocusState() {
  if (!myFocusState) myFocusState = loadMyFocusState();
  return myFocusState;
}

function saveMyFocusState() {
  if (!myFocusStorageKey) return false;
  const state = getMyFocusState();
  const payload = JSON.stringify({
    v: 1,
    items: state.items,
    notes: state.notes,
    pos: state.pos ? { r: Math.round(state.pos.r), b: Math.round(state.pos.b) } : null,
    view: state.view,
    large: state.large ? 1 : 0,
    mode: state.mode ? 1 : 0
  });
  try {
    localStorage.setItem(myFocusStorageKey, payload);
    setMyFocusFootMessage("");
    return true;
  } catch (error) {
    console.warn("Could not save My Focus (browser storage may be full).", error);
    setMyFocusFootMessage("Not saved — browser storage is full. Changes stay until you reload.");
    return false;
  }
}

function setMyFocusFootMessage(message) {
  const foot = myFocusEls?.foot;
  if (!foot) return;
  foot.textContent = message;
  foot.hidden = !message;
}

function myFocusKeyForTicket(ticket) {
  const id = ticketStableId(ticket);
  if (id) return `id:${id}`;
  const identity = ticketIdentityKey(ticket || {});
  return identity && identity !== "||" ? `k:${identity}` : "";
}

function isMyFocusKey(key) {
  if (!key) return false;
  getMyFocusState();
  return myFocusKeySet.has(key);
}

function isMyFocusTicket(ticket) {
  return isMyFocusKey(myFocusKeyForTicket(ticket));
}

function isMyFocusModeOn() {
  return Boolean(getMyFocusState().mode);
}

function getMyFocusCount() {
  return getMyFocusState().items.length;
}

let openOverflowMenuRoot = null;

function closeOverflowMenu(root = openOverflowMenuRoot) {
  if (!root) return;
  const trigger = root.querySelector(".overflow-menu-trigger");
  const panel = root.querySelector(".overflow-menu-panel");
  if (panel) {
    panel.hidden = true;
    panel.style.cssText = "";
  }
  trigger?.setAttribute("aria-expanded", "false");
  if (openOverflowMenuRoot === root) openOverflowMenuRoot = null;
}

function closeAllOverflowMenus() {
  document.querySelectorAll(".overflow-menu-trigger[aria-expanded='true']").forEach((trigger) => {
    const root = trigger.closest(".overflow-menu");
    if (root) closeOverflowMenu(root);
  });
  openOverflowMenuRoot = null;
}

function positionOverflowMenuPanel(trigger, panel) {
  const rect = trigger.getBoundingClientRect();
  const maxWidth = Math.min(240, Math.max(160, window.innerWidth - 16));
  panel.hidden = false;
  panel.style.position = "fixed";
  panel.style.zIndex = "1600";
  panel.style.minWidth = "172px";
  panel.style.maxWidth = `${maxWidth}px`;
  panel.style.width = "max-content";
  panel.style.visibility = "hidden";
  panel.style.top = "0";
  panel.style.left = "0";
  panel.style.right = "auto";
  panel.style.bottom = "auto";

  const panelHeight = panel.offsetHeight || 0;
  const panelWidth = Math.min(panel.offsetWidth || 180, maxWidth);
  let top = rect.bottom + 6;
  let left = rect.right - panelWidth;
  if (left < 8) left = 8;
  if (left + panelWidth > window.innerWidth - 8) {
    left = Math.max(8, window.innerWidth - panelWidth - 8);
  }
  if (top + panelHeight > window.innerHeight - 8) {
    const above = rect.top - 6 - panelHeight;
    if (above >= 8) top = above;
    else top = Math.max(8, window.innerHeight - panelHeight - 8);
  }
  panel.style.top = `${Math.round(top)}px`;
  panel.style.left = `${Math.round(left)}px`;
  panel.style.visibility = "";
}

function openOverflowMenu(root) {
  if (!root) return;
  closeTicketExclusivePopovers("overflow");
  if (openOverflowMenuRoot && openOverflowMenuRoot !== root) closeOverflowMenu(openOverflowMenuRoot);
  const trigger = root.querySelector(".overflow-menu-trigger");
  const panel = root.querySelector(".overflow-menu-panel");
  if (!trigger || !panel) return;
  positionOverflowMenuPanel(trigger, panel);
  trigger.setAttribute("aria-expanded", "true");
  openOverflowMenuRoot = root;
}

function toggleOverflowMenu(root) {
  if (!root) return;
  const open = root.querySelector(".overflow-menu-trigger")?.getAttribute("aria-expanded") === "true";
  if (open) closeOverflowMenu(root);
  else openOverflowMenu(root);
}

function renderOverflowMenuHtml(items = []) {
  const rows = (items || []).filter(Boolean).map((item) => {
    const classes = [
      "overflow-menu-item",
      item.className || "",
      item.danger ? "is-danger" : ""
    ].filter(Boolean).join(" ");
    const attrs = item.attrs ? ` ${item.attrs}` : "";
    const disabled = item.disabled ? " disabled" : "";
    const pressed = item.pressed == null ? "" : ` aria-pressed="${item.pressed ? "true" : "false"}"`;
    const title = item.title ? ` title="${escapeHtml(item.title)}"` : "";
    const ariaLabel = item.ariaLabel || item.label
      ? ` aria-label="${escapeHtml(item.ariaLabel || item.label)}"`
      : "";
    const icon = item.icon
      ? `<span class="overflow-menu-icon overflow-menu-icon-${escapeHtml(item.icon)}" aria-hidden="true"></span>`
      : "";
    return `<button type="button" class="${classes}" role="menuitem"${attrs}${disabled}${pressed}${title}${ariaLabel}>${icon}<span class="overflow-menu-label">${escapeHtml(item.label || "")}</span></button>`;
  }).join("");

  return `<div class="overflow-menu">
    <button type="button" class="overflow-menu-trigger" aria-haspopup="menu" aria-expanded="false" aria-label="More actions" title="More actions">
      <span class="overflow-menu-trigger-glyph" aria-hidden="true">⋯</span>
    </button>
    <div class="overflow-menu-panel" role="menu" hidden>${rows}</div>
  </div>`;
}

function initOverflowMenus() {
  if (window.__overflowMenusBound) return;
  window.__overflowMenusBound = true;

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.(".overflow-menu-trigger");
    if (trigger) {
      event.preventDefault();
      event.stopPropagation();
      const root = trigger.closest(".overflow-menu");
      if (root) toggleOverflowMenu(root);
      return;
    }

    const item = event.target.closest?.(".overflow-menu-item");
    if (item && openOverflowMenuRoot?.contains(item) && !item.disabled) {
      queueMicrotask(() => closeOverflowMenu());
      return;
    }

    if (!openOverflowMenuRoot) return;
    if (openOverflowMenuRoot.contains(event.target)) return;
    closeOverflowMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !openOverflowMenuRoot) return;
    event.preventDefault();
    const trigger = openOverflowMenuRoot.querySelector(".overflow-menu-trigger");
    closeOverflowMenu();
    trigger?.focus();
  });

  window.addEventListener("resize", () => closeAllOverflowMenus());
  document.addEventListener("scroll", (event) => {
    if (!openOverflowMenuRoot) return;
    if (openOverflowMenuRoot.querySelector(".overflow-menu-panel")?.contains(event.target)) return;
    closeAllOverflowMenus();
  }, true);
}

function renderTicketRowActionsHtml(ticket, {
  unsynced = false,
  unsyncedKey = "",
  retrying = false,
  subtask = false,
  focusKey = ""
} = {}) {
  const items = [];
  const milestoneKey = milestoneActionKey(ticket);
  const focusOn = isMyFocusKey(focusKey);

  if (unsynced) {
    items.push({
      className: `ticket-retry-sync-button${retrying ? " is-syncing" : ""}`,
      icon: "retry",
      label: "Retry save",
      disabled: retrying,
      attrs: `data-unsynced-key="${escapeHtml(unsyncedKey)}"`
    });
    items.push({
      className: "ticket-discard-local-button",
      icon: "delete",
      label: "Discard",
      danger: true,
      attrs: `data-unsynced-key="${escapeHtml(unsyncedKey)}"`
    });
  } else {
    if (!subtask) {
      items.push({
        className: "ticket-subtask-button",
        icon: "add",
        label: "Add sub-task",
        attrs: `data-sheet-row="${ticket.sheetRow}"`
      });
    }
    const milestoneLabel = isMilestoneToday(ticket)
      ? `Set milestone to ${milestoneAdvanceTargetLabel(getNextMilestoneAdvanceDateValue())}`
      : "Set milestone to today";
    items.push({
      className: [
        "ticket-milestone-today-button",
        isMilestoneToday(ticket) ? "is-today" : "",
        isMilestoneTomorrow(ticket) ? "is-tomorrow" : "",
        milestoneActionInFlight.has(milestoneKey) ? "is-syncing" : ""
      ].filter(Boolean).join(" "),
      icon: "milestone",
      label: milestoneLabel,
      attrs: `data-sheet-row="${ticket.sheetRow}"`
    });
    items.push({
      className: `ticket-duplicate-button${duplicateTicketInFlight.has(milestoneKey) ? " is-syncing" : ""}`,
      icon: "copy",
      label: "Duplicate",
      disabled: duplicateTicketInFlight.has(milestoneKey),
      attrs: `data-sheet-row="${ticket.sheetRow}"`
    });
    items.push({
      className: "ticket-edit-button",
      icon: "edit",
      label: "Edit",
      attrs: `data-sheet-row="${ticket.sheetRow}" data-outside-hours="${completionOutsideOffice(ticket) || isOutsideHoursMarked(ticket) ? "1" : "0"}"`
    });
  }

  if (focusKey) {
    items.push({
      className: `ticket-focus-button${focusOn ? " is-on" : ""}`,
      icon: "star",
      label: focusOn ? "Remove from My Focus" : "Add to My Focus",
      pressed: focusOn,
      attrs: `data-focus-key="${escapeHtml(focusKey)}"`
    });
  }

  return `<div class="ticket-row-actions">${renderOverflowMenuHtml(items)}</div>`;
}

function myFocusButtonHtml(key, { inline = false } = {}) {
  if (!key) return "";
  const on = isMyFocusKey(key);
  const label = on ? "Remove from My Focus" : "Add to My Focus";
  return `<button class="ticket-focus-button${on ? " is-on" : ""}${inline ? " is-inline" : ""}" type="button" data-focus-key="${escapeHtml(key)}" aria-pressed="${on ? "true" : "false"}" aria-label="${label}" title="${label}"><span aria-hidden="true">${on ? "★" : "☆"}</span></button>`;
}

function findTicketByMyFocusKey(key, tickets = getValidTickets()) {
  if (!key) return null;
  return tickets.find((ticket) => myFocusKeyForTicket(ticket) === key) || null;
}

function syncMyFocusRowState(key) {
  if (!key) return;
  const on = isMyFocusKey(key);
  const selector = `[data-focus-key="${CSS.escape(key)}"]`;
  [rows, projectRows].forEach((bodyEl) => {
    bodyEl?.querySelectorAll(`tr${selector}`).forEach((row) => row.classList.toggle("is-my-focus", on));
    bodyEl?.querySelectorAll(`.ticket-focus-button${selector}`).forEach((button) => {
      const label = on ? "Remove from My Focus" : "Add to My Focus";
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.setAttribute("aria-label", label);
      button.title = label;
      const menuLabel = button.querySelector(".overflow-menu-label");
      if (menuLabel) {
        menuLabel.textContent = label;
      } else {
        const glyph = button.querySelector("span");
        if (glyph) glyph.textContent = on ? "★" : "☆";
      }
    });
  });
}

function toggleMyFocusTicket(key) {
  if (!key) return;
  const state = getMyFocusState();
  const index = state.items.findIndex((entry) => entry.k === key);
  if (index >= 0) {
    state.items.splice(index, 1);
  } else {
    if (state.items.length >= MY_FOCUS_MAX_ITEMS) {
      setStatus("error", `My Focus holds up to ${MY_FOCUS_MAX_ITEMS} tickets. Remove one first.`);
      return;
    }
    state.items.push(buildMyFocusEntry(key, findTicketByMyFocusKey(key)));
  }
  myFocusKeySet = new Set(state.items.map((entry) => entry.k));
  saveMyFocusState();
  syncMyFocusRowState(key);
  renderMyFocusNote();
  if (state.mode) scheduleRenderTickets({ immediate: true, activeOnly: true });
}

function buildMyFocusEntry(key, ticket) {
  const entry = {
    k: key,
    n: String(ticket?.Task || "").slice(0, MY_FOCUS_NAME_MAX),
    p: normalizePriority(ticket?.Priority),
    d: 0
  };
  applyMyFocusCompletion(entry, ticket);
  return entry;
}

/** Of the tickets one create produced, keep the signed-in user's own; all of them when none are theirs. */
function pickCreatedTicketsForMyFocus(tickets) {
  const user = typeof Auth !== "undefined" ? Auth.currentUser?.() : null;
  const names = [user?.name, user?.username].map((value) => cleanText(value).toLowerCase()).filter(Boolean);
  const own = tickets.filter((ticket) => getTicketAssignees(ticket).some((owner) => names.includes(cleanText(owner).toLowerCase())));
  return own.length ? own : tickets;
}

function addTicketsToMyFocus(tickets) {
  if (!myFocusEls) return;
  const state = getMyFocusState();
  const added = [];
  tickets.forEach((ticket) => {
    const key = myFocusKeyForTicket(ticket);
    if (!key || myFocusKeySet.has(key)) return;
    if (state.items.length >= MY_FOCUS_MAX_ITEMS) return;
    state.items.push(buildMyFocusEntry(key, ticket));
    myFocusKeySet.add(key);
    added.push(key);
  });
  if (!added.length) return;
  saveMyFocusState();
  added.forEach(syncMyFocusRowState);
  renderMyFocusNote();
}

/** The sheet may answer a create with its own ticketId; follow it so the entry keeps matching the row. */
function rekeyCreatedMyFocusTickets(createdTickets) {
  if (!myFocusEls || !createdTickets.length) return;
  const state = getMyFocusState();
  const stored = readTickets();
  const changed = [];
  createdTickets.forEach((ticket) => {
    const oldKey = myFocusKeyForTicket(ticket);
    const entry = state.items.find((item) => item.k === oldKey);
    const submissionId = cleanText(ticket.submissionId);
    if (!entry || !submissionId) return;
    const owner = cleanText(ticket.Owner).toLowerCase();
    const saved = stored.find((candidate) => cleanText(candidate.submissionId) === submissionId
      && cleanText(candidate.Owner).toLowerCase() === owner);
    const newKey = saved ? myFocusKeyForTicket(saved) : "";
    if (!newKey || newKey === oldKey || myFocusKeySet.has(newKey)) return;
    entry.k = newKey;
    changed.push(oldKey, newKey);
  });
  if (!changed.length) return;
  myFocusKeySet = new Set(state.items.map((entry) => entry.k));
  saveMyFocusState();
  changed.forEach(syncMyFocusRowState);
  renderMyFocusNote();
}

function resetTicketFormFocusToggle() {
  if (ticketFormFocusField) ticketFormFocusField.hidden = !myFocusEls;
  if (ticketFormFocusToggle) ticketFormFocusToggle.checked = true;
}

function syncTicketEditFocusToggle(ticket) {
  const key = ticket ? myFocusKeyForTicket(ticket) : "";
  if (ticketEditFocusField) ticketEditFocusField.hidden = !myFocusEls || !key;
  if (!ticketEditFocusToggle) return;
  ticketEditFocusToggle.dataset.focusKey = key;
  ticketEditFocusToggle.checked = isMyFocusKey(key);
}

function setMyFocusMode(on, { render = true } = {}) {
  const state = getMyFocusState();
  const next = Boolean(on);
  if (state.mode === next) return;
  state.mode = next;
  saveMyFocusState();
  updateMyFocusCounters();
  if (render) scheduleRenderTickets({ immediate: true, activeOnly: true });
}

function setMyFocusView(view) {
  const state = getMyFocusState();
  if (!MY_FOCUS_VIEWS.includes(view)) return;
  state.view = view;
  saveMyFocusState();
  applyMyFocusView();
}

function applyMyFocusView() {
  const els = myFocusEls;
  if (!els) return;
  const state = getMyFocusState();
  els.note.dataset.view = state.view;
  els.note.classList.toggle("is-large", state.large);
  els.note.hidden = state.view === "closed";
  els.card.hidden = state.view !== "expanded";
  els.bubble.hidden = state.view !== "minimized";
  els.expand.setAttribute("aria-pressed", state.large ? "true" : "false");
  const expandLabel = state.large ? "Restore My Focus size" : "Expand My Focus";
  els.expand.setAttribute("aria-label", expandLabel);
  els.expand.title = state.large ? "Restore size" : "Expand";
  clampMyFocusPosition();
}

function updateMyFocusCounters() {
  const els = myFocusEls;
  if (!els) return;
  const state = getMyFocusState();
  const count = state.items.length;
  const doneCount = state.items.filter((entry) => entry.d).length;
  const modeLabel = `⭐ My Focus (${count})`;
  const modeTitle = state.mode
    ? "Focus Mode on — click to show all tickets"
    : "Show only My Focus tickets (also reopens the My Focus note)";
  document.querySelectorAll(".my-focus-mode-button").forEach((button) => {
    button.textContent = modeLabel;
    button.classList.toggle("is-active", state.mode);
    button.setAttribute("aria-pressed", state.mode ? "true" : "false");
    button.title = modeTitle;
  });
  els.count.textContent = count ? `${doneCount}/${count}` : "0";
  els.count.title = `${doneCount} of ${count} done today`;
  els.bubbleCount.textContent = String(count);
  els.bubble.setAttribute("aria-label", `Expand My Focus (${count} task${count === 1 ? "" : "s"})`);
}

function myFocusListItemHtml(entry) {
  const missing = myFocusMissingKeys.has(entry.k);
  const ticketCompleted = myFocusCompletedKeys.has(entry.k);
  const done = Boolean(entry.d) || ticketCompleted;
  const name = entry.n || "(untitled ticket)";
  const priorityClass = normalizePriority(entry.p) === "80" ? "high" : "low";
  const priorityLabel = formatPriorityLabel(entry.p) || "Low";
  const nameHtml = missing
    ? `<span class="my-focus-name" title="Not in the loaded tickets (deleted or not loaded yet)">${escapeHtml(name)} <em>(not loaded)</em></span>`
    : `<button class="my-focus-name" type="button" data-focus-jump title="Go to ticket">${escapeHtml(name)}</button>`;
  // A Completed ticket locks the box on; the note never writes ticket status, so unticking cannot reopen it.
  const checkHtml = ticketCompleted
    ? `<input class="my-focus-check" type="checkbox" checked disabled title="Completed in ticket" aria-label="Completed in ticket: ${escapeHtml(name)}">`
    : `<input class="my-focus-check" type="checkbox" ${entry.d ? "checked" : ""} aria-label="Done for today: ${escapeHtml(name)}">`;
  return `
    <li class="my-focus-item${done ? " is-done" : ""}${ticketCompleted ? " is-ticket-completed" : ""}${missing ? " is-missing" : ""}" data-focus-key="${escapeHtml(entry.k)}">
      ${checkHtml}
      ${nameHtml}
      <span class="priority-pill priority-${priorityClass} my-focus-priority">${escapeHtml(priorityLabel)}</span>
      <button class="my-focus-remove" type="button" data-focus-remove aria-label="Remove ${escapeHtml(name)} from My Focus" title="Remove from My Focus">×</button>
    </li>`;
}

function computeMyFocusListSignature() {
  return getMyFocusState().items
    .map((entry) => `${entry.k}\u0001${entry.n}\u0001${entry.p}\u0001${entry.d}\u0001${myFocusMissingKeys.has(entry.k) ? 1 : 0}\u0001${myFocusCompletedKeys.has(entry.k) ? 1 : 0}`)
    .join("\u0002");
}

function renderMyFocusNote({ force = false } = {}) {
  const els = myFocusEls;
  if (!els) return;
  const state = getMyFocusState();
  updateMyFocusCounters();
  const signature = computeMyFocusListSignature();
  if (!force && signature === myFocusListSignature) return;
  myFocusListSignature = signature;
  els.list.innerHTML = state.items.map(myFocusListItemHtml).join("");
  els.empty.hidden = state.items.length > 0;
}

/** Re-resolve stored focus entries against freshly loaded tickets (names, priority, missing). */
function refreshMyFocusFromTickets(tickets) {
  if (!myFocusEls) return;
  const state = getMyFocusState();
  if (!state.items.length) {
    myFocusMissingKeys = new Set();
    myFocusCompletedKeys = new Set();
    renderMyFocusNote();
    return;
  }
  const byKey = new Map();
  const byIdentity = new Map();
  (Array.isArray(tickets) ? tickets : []).forEach((ticket) => {
    const key = myFocusKeyForTicket(ticket);
    if (key && !byKey.has(key)) byKey.set(key, ticket);
    const identity = ticketIdentityKey(ticket);
    if (!byIdentity.has(identity)) byIdentity.set(identity, ticket);
  });

  let dirty = false;
  const missing = new Set();
  const completed = new Set();
  const upgradedKeys = [];
  state.items.forEach((entry) => {
    let ticket = byKey.get(entry.k);
    // Older rows without a ticketId are keyed by Task||Owner; adopt the id once the sheet assigns one.
    if (!ticket && entry.k.startsWith("k:")) {
      const candidate = byIdentity.get(entry.k.slice(2));
      const upgraded = candidate ? myFocusKeyForTicket(candidate) : "";
      if (upgraded && !myFocusKeySet.has(upgraded)) {
        upgradedKeys.push(entry.k, upgraded);
        entry.k = upgraded;
        ticket = candidate;
        dirty = true;
      }
    }
    if (!ticket) {
      missing.add(entry.k);
      return;
    }
    if (isTicketCompleted(ticket)) completed.add(entry.k);
    const name = String(ticket.Task || "").slice(0, MY_FOCUS_NAME_MAX);
    const priority = normalizePriority(ticket.Priority);
    if (name && name !== entry.n) {
      entry.n = name;
      dirty = true;
    }
    if (priority !== entry.p) {
      entry.p = priority;
      dirty = true;
    }
    if (applyMyFocusCompletion(entry, ticket)) dirty = true;
  });
  myFocusMissingKeys = missing;
  myFocusCompletedKeys = completed;
  if (dirty) {
    myFocusKeySet = new Set(state.items.map((entry) => entry.k));
    saveMyFocusState();
    upgradedKeys.forEach(syncMyFocusRowState);
  }
  renderMyFocusNote();
}

function jumpToMyFocusTicket(key) {
  const selector = `tr[data-focus-key="${CSS.escape(key)}"]`;
  const activeTab = getActiveTabName();
  let row = null;
  if (activeTab === "projects") row = projectRows?.querySelector(selector);
  if (!row || row.hidden) {
    if (getActiveTabName() !== "tickets") setActiveTab("tickets");
    row = rows?.querySelector(selector);
  }
  if (!row || row.hidden) {
    const ticket = findTicketByMyFocusKey(key);
    if (ticket && Number(ticket.sheetRow) > 0 && canEditTickets()) {
      openTicketEditor(ticket.sheetRow);
      return;
    }
    setStatus("", "That focus ticket is hidden by the current filters.");
    return;
  }
  row.scrollIntoView({ block: "center", behavior: "smooth" });
  row.classList.remove("my-focus-flash");
  void row.offsetWidth;
  row.classList.add("my-focus-flash");
  window.setTimeout(() => row.classList.remove("my-focus-flash"), 1700);
}

function flushMyFocusNotes() {
  if (!myFocusNotesTimer) return;
  window.clearTimeout(myFocusNotesTimer);
  myFocusNotesTimer = 0;
  saveMyFocusState();
}

function myFocusViewport() {
  return {
    width: document.documentElement.clientWidth || window.innerWidth,
    height: window.innerHeight || document.documentElement.clientHeight
  };
}

/** Positions are stored as right/bottom offsets so the bubble and note share a corner. */
function setMyFocusOffsets(right, bottom) {
  const note = myFocusEls?.note;
  if (!note) return null;
  const { width: vw, height: vh } = myFocusViewport();
  const rect = note.getBoundingClientRect();
  const maxRight = Math.max(MY_FOCUS_EDGE, vw - rect.width - MY_FOCUS_EDGE);
  const maxBottom = Math.max(MY_FOCUS_EDGE, vh - rect.height - MY_FOCUS_EDGE);
  const r = Math.min(Math.max(MY_FOCUS_EDGE, right), maxRight);
  const b = Math.min(Math.max(MY_FOCUS_EDGE, bottom), maxBottom);
  note.style.right = `${r}px`;
  note.style.bottom = `${b}px`;
  return { r, b };
}

function clampMyFocusPosition() {
  const els = myFocusEls;
  if (!els || els.note.hidden) return;
  const state = getMyFocusState();
  if (!state.pos) {
    els.note.style.right = "";
    els.note.style.bottom = "";
    return;
  }
  const clamped = setMyFocusOffsets(state.pos.r, state.pos.b);
  if (clamped) state.pos = clamped;
}

function startMyFocusDrag(event, handle) {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const note = myFocusEls.note;
  const rect = note.getBoundingClientRect();
  const { width: vw, height: vh } = myFocusViewport();
  const startX = event.clientX;
  const startY = event.clientY;
  const startRight = vw - rect.right;
  const startBottom = vh - rect.bottom;
  let moved = false;
  try { handle.setPointerCapture(event.pointerId); } catch { /* capture is optional */ }

  const onMove = (moveEvent) => {
    const dx = moveEvent.clientX - startX;
    const dy = moveEvent.clientY - startY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!moved) {
      moved = true;
      note.classList.add("is-dragging");
    }
    moveEvent.preventDefault();
    setMyFocusOffsets(startRight - dx, startBottom - dy);
  };
  const onEnd = () => {
    handle.removeEventListener("pointermove", onMove);
    handle.removeEventListener("pointerup", onEnd);
    handle.removeEventListener("pointercancel", onEnd);
    try { handle.releasePointerCapture(event.pointerId); } catch { /* already released */ }
    note.classList.remove("is-dragging");
    if (!moved) return;
    if (handle === myFocusEls.bubble) {
      myFocusSuppressBubbleClick = true;
      window.setTimeout(() => { myFocusSuppressBubbleClick = false; }, 0);
    }
    const r = parseFloat(note.style.right);
    const b = parseFloat(note.style.bottom);
    if (Number.isFinite(r) && Number.isFinite(b)) {
      getMyFocusState().pos = { r, b };
      saveMyFocusState();
    }
  };
  handle.addEventListener("pointermove", onMove);
  handle.addEventListener("pointerup", onEnd);
  handle.addEventListener("pointercancel", onEnd);
}

function onMyFocusTableClick(event) {
  const button = event.target.closest?.(".ticket-focus-button");
  if (!button || !event.currentTarget.contains(button)) return;
  event.stopPropagation();
  toggleMyFocusTicket(button.dataset.focusKey || "");
}

function initMyFocus() {
  const note = document.querySelector("#myFocusNote");
  if (!note || !myFocusUserStorageKey()) return;
  myFocusEls = {
    note,
    card: note.querySelector("#myFocusCard"),
    head: note.querySelector("#myFocusHead"),
    count: note.querySelector("#myFocusCount"),
    list: note.querySelector("#myFocusList"),
    empty: note.querySelector("#myFocusEmpty"),
    notes: note.querySelector("#myFocusNotes"),
    foot: note.querySelector("#myFocusFoot"),
    bubble: note.querySelector("#myFocusBubble"),
    bubbleCount: note.querySelector("#myFocusBubbleCount"),
    minimize: note.querySelector("#myFocusMinimize"),
    expand: note.querySelector("#myFocusExpand"),
    close: note.querySelector("#myFocusClose"),
    modeButton: document.querySelector("#myFocusModeButton")
  };
  const els = myFocusEls;
  const state = getMyFocusState();

  els.notes.value = state.notes;
  els.notes.addEventListener("input", () => {
    state.notes = els.notes.value.slice(0, MY_FOCUS_NOTES_MAX);
    if (myFocusNotesTimer) window.clearTimeout(myFocusNotesTimer);
    myFocusNotesTimer = window.setTimeout(() => {
      myFocusNotesTimer = 0;
      saveMyFocusState();
    }, 500);
  });
  els.notes.addEventListener("blur", flushMyFocusNotes);
  window.addEventListener("pagehide", flushMyFocusNotes);

  els.list.addEventListener("change", (event) => {
    const check = event.target.closest(".my-focus-check");
    if (!check) return;
    const item = check.closest(".my-focus-item");
    const entry = state.items.find((candidate) => candidate.k === item?.dataset.focusKey);
    if (!entry || myFocusCompletedKeys.has(entry.k)) return;
    entry.d = check.checked ? 1 : 0;
    if (entry.d) entry.c = "manual";
    else delete entry.c;
    item.classList.toggle("is-done", check.checked);
    myFocusListSignature = computeMyFocusListSignature();
    saveMyFocusState();
    updateMyFocusCounters();
  });
  els.list.addEventListener("click", (event) => {
    const item = event.target.closest(".my-focus-item");
    const key = item?.dataset.focusKey;
    if (!key) return;
    if (event.target.closest("[data-focus-remove]")) {
      toggleMyFocusTicket(key);
    } else if (event.target.closest("[data-focus-jump]")) {
      jumpToMyFocusTicket(key);
    }
  });

  els.minimize.addEventListener("click", () => setMyFocusView("minimized"));
  els.close.addEventListener("click", () => setMyFocusView("closed"));
  els.expand.addEventListener("click", () => {
    state.large = !state.large;
    saveMyFocusState();
    applyMyFocusView();
  });
  els.bubble.addEventListener("click", () => {
    if (myFocusSuppressBubbleClick) return;
    setMyFocusView("expanded");
  });
  els.bubble.addEventListener("pointerdown", (event) => startMyFocusDrag(event, els.bubble));
  els.head.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    startMyFocusDrag(event, els.head);
  });

  const onMyFocusModeClick = () => {
    if (state.view === "closed") setMyFocusView("expanded");
    setMyFocusMode(!state.mode);
  };
  document.querySelectorAll(".my-focus-mode-button").forEach((button) => {
    button.addEventListener("click", onMyFocusModeClick);
  });

  rows?.addEventListener("click", onMyFocusTableClick);
  projectRows?.addEventListener("click", onMyFocusTableClick);

  ticketEditFocusToggle?.addEventListener("change", () => {
    const key = ticketEditFocusToggle.dataset.focusKey || "";
    if (isMyFocusKey(key) !== ticketEditFocusToggle.checked) toggleMyFocusTicket(key);
    ticketEditFocusToggle.checked = isMyFocusKey(key);
  });

  window.addEventListener("resize", () => {
    if (myFocusResizeFrame) return;
    myFocusResizeFrame = window.requestAnimationFrame(() => {
      myFocusResizeFrame = 0;
      clampMyFocusPosition();
    });
  });

  // The note is anchored by its bottom edge, so it grows upward when items load,
  // items are added, or the notes box is resized. Re-clamp so the drag handle stays on screen.
  if (typeof ResizeObserver === "function") {
    let sizeFrame = 0;
    new ResizeObserver(() => {
      if (sizeFrame) return;
      sizeFrame = window.requestAnimationFrame(() => {
        sizeFrame = 0;
        if (!els.note.classList.contains("is-dragging")) clampMyFocusPosition();
      });
    }).observe(els.note);
  }

  applyMyFocusView();
  renderMyFocusNote({ force: true });
  clampMyFocusPosition();
}

function renderTicketTable(tickets, options = {}) {
  const bodyEl = options.bodyEl || rows;
  const tableEl = options.tableEl || ticketTable;
  const actionsHeaderEl = options.actionsHeaderEl || ticketActionsHeader;
  const emptyMessage = options.emptyMessage || "No tickets match the current filters.";
  const collapsePanel = normalizeSubtaskCollapsePanel(options.collapsePanel || options.loadMoreKind || "tickets");
  if (!bodyEl) return;

  const canEdit = canEditTickets();
  const showActions = canEdit;
  const showCompletedAt = Boolean(options.showCompletedAt);
  const keepAllRows = Boolean(options.keepAllRows);
  const focusMode = Boolean(options.focusMode);
  if (tableEl) {
    tableEl.classList.toggle("ticket-table-can-edit", showActions);
    tableEl.classList.toggle("ticket-table-show-completed", showCompletedAt);
  }
  if (actionsHeaderEl) {
    actionsHeaderEl.hidden = !showActions;
  }
  if (bodyEl === rows && ticketCompletedAtHeader) {
    ticketCompletedAtHeader.hidden = !showCompletedAt;
  }

  const columnCount = (showActions ? 11 : 10) + (showCompletedAt ? 1 : 0);
  const pageLimit = Number(options.pageLimit) > 0 ? Number(options.pageLimit) : 0;
  const loadMoreKind = options.loadMoreKind || "";

  if (!tickets.length) {
    bodyEl.innerHTML = `<tr class="empty-row"><td colspan="${columnCount}">${escapeHtml(emptyMessage)}</td></tr>`;
    return;
  }

  const childCounts = new Map();
  const parentsWithCompletedChildren = new Set();
  // Prefer the rows in this table; also scan the full sheet so completed-child
  // badges stay accurate even if filters momentarily omit a child.
  const markCompletedParents = (list) => {
    (Array.isArray(list) ? list : []).forEach((ticket) => {
      if (!isSubtaskTicket(ticket) || !isTicketCompleted(ticket)) return;
      const parentRow = Number(ticket.parentSheetRow);
      if (parentRow) parentsWithCompletedChildren.add(parentRow);
    });
  };
  tickets.forEach((ticket) => {
    if (!isSubtaskTicket(ticket)) return;
    const parentRow = Number(ticket.parentSheetRow);
    if (!parentRow) return;
    childCounts.set(parentRow, (childCounts.get(parentRow) || 0) + 1);
    if (isTicketCompleted(ticket)) parentsWithCompletedChildren.add(parentRow);
  });
  markCompletedParents(typeof getValidTickets === "function" ? getValidTickets() : null);

  // Focus Mode can list a sub-task without its parent; never hide such orphans.
  const listedParentRows = focusMode
    ? new Set(tickets.filter((ticket) => !isSubtaskTicket(ticket)).map((ticket) => Number(ticket.sheetRow)))
    : null;
  const isFocusOrphanSubtask = (ticket) => Boolean(listedParentRows)
    && isSubtaskTicket(ticket)
    && !listedParentRows.has(Number(ticket.parentSheetRow));

  const isChildHiddenByCollapse = (ticket) => {
    if (!isSubtaskTicket(ticket)) return false;
    if (isFocusOrphanSubtask(ticket)) return false;
    const parentRow = Number(ticket.parentSheetRow);
    if (isSubtaskParentCollapsed(parentRow, collapsePanel)) return true;
    if (isCompletedSubtaskHidden(ticket, collapsePanel)) return true;
    return false;
  };

  // Open children stay visible while expanded; completed kids need show-completed.
  // The outside-hours filter already narrowed to completed rows, so keep every match visible.
  const displayTickets = keepAllRows
    ? tickets
    : tickets.filter((ticket) => !isChildHiddenByCollapse(ticket));
  const visibleTickets = pageLimit && displayTickets.length > pageLimit
    ? displayTickets.slice(0, pageLimit)
    : displayTickets;
  const remaining = Math.max(0, displayTickets.length - visibleTickets.length);

  // Serial numbers are display positions: every shown row (parent, standalone or
  // sub-task) is numbered; rows hidden by a collapsed parent are skipped.
  let serialNo = 0;

  const rowsHtml = visibleTickets
    .map((ticket) => {
      const parent = getParentTicket(ticket);
      const subtask = isSubtaskTicket(ticket);
      const parentRow = Number(ticket.sheetRow);
      const childCount = childCounts.get(parentRow) || 0;
      const hasChildren = !subtask && childCount > 0;
      const hasCompletedChild = hasChildren && parentsWithCompletedChildren.has(parentRow);
      const collapsed = hasChildren && isSubtaskParentCollapsed(parentRow, collapsePanel);
      const showingCompleted = hasChildren && isSessionShowingCompletedSubtasks(parentRow, collapsePanel);
      const parentCollapsed = !keepAllRows && subtask && !isFocusOrphanSubtask(ticket) && isSubtaskParentCollapsed(
        Number(ticket.parentSheetRow),
        collapsePanel
      );
      const serialLabel = parentCollapsed ? "" : String(++serialNo);
      const focusKey = myFocusKeyForTicket(ticket);
      const isFocus = isMyFocusKey(focusKey);

      let toggleTitle = "Hide sub-tasks";
      let toggleAria = `Collapse ${childCount} sub-task${childCount === 1 ? "" : "s"}`;
      if (collapsed) {
        toggleTitle = "Show sub-tasks";
        toggleAria = `Expand ${childCount} sub-task${childCount === 1 ? "" : "s"}`;
      } else if (hasCompletedChild && !showingCompleted) {
        toggleTitle = "Show completed sub-tasks";
        toggleAria = `Show completed sub-tasks (${childCount} total)`;
      }

      let taskCell = "";
      if (subtask) {
        taskCell = `<div class="ticket-task-head ticket-task-head-sub"><span class="subtask-indicator" title="Sub-task${parent ? ` of ${escapeHtml(parent.Task || "")}` : ""}">↳</span><span class="ticket-parent-task">${escapeHtml(ticket.Task)}</span>${isRecurringTemplateTicket(ticket) ? `<span class="recurring-badge" title="${escapeHtml(formatRecurrenceLabel(ticket.Recurrence))}">Recurring</span>` : ""}</div>`;
      } else if (hasChildren) {
        taskCell = `
          <div class="ticket-task-head">
            <button
              class="ticket-subtask-toggle"
              type="button"
              data-sheet-row="${parentRow}"
              data-collapse-panel="${collapsePanel}"
              data-has-completed-child="${hasCompletedChild ? "1" : "0"}"
              data-show-completed="${showingCompleted ? "1" : "0"}"
              aria-expanded="${collapsed ? "false" : "true"}"
              aria-label="${toggleAria}"
              title="${toggleTitle}"
            >${collapsed ? "▸" : "▾"}</button>
            <span class="ticket-parent-task">${escapeHtml(ticket.Task)}</span>
            <span class="ticket-subtask-count">${childCount}</span>
            ${isRecurringTemplateTicket(ticket) ? `<span class="recurring-badge" title="${escapeHtml(formatRecurrenceLabel(ticket.Recurrence))}">Recurring</span>` : ""}
          </div>
        `;
      } else {
        taskCell = isRecurringTemplateTicket(ticket)
          ? `<div class="ticket-task-head"><span class="ticket-parent-task">${escapeHtml(ticket.Task)}</span><span class="recurring-badge" title="${escapeHtml(formatRecurrenceLabel(ticket.Recurrence))}">Recurring</span></div>`
          : escapeHtml(ticket.Task);
      }

      const unsynced = isUnsyncedLocalTicket(ticket);
      const unsyncedKey = unsynced ? unsyncedTicketKey(ticket) : "";
      const retrying = unsynced && unsyncedCreateRetryInFlight;
      if (unsynced) {
        taskCell += `<span class="unsynced-badge" title="Only in this browser — not in Google Sheets yet">Not saved</span>`;
      }

      const rowClasses = [
        statusClass(ticket.Status),
        unsynced ? "is-unsynced" : "",
        showsMilestoneTodayHighlight(ticket) ? "milestone-today" : "",
        options.highlightImportantRemarks && hasImportantRemarks(ticket) ? "remarks-important" : "",
        subtask ? "subtask-row" : "",
        hasChildren ? "has-subtasks" : "",
        collapsed ? "subtasks-collapsed" : "",
        parentCollapsed ? "subtask-hidden" : "",
        isFocus ? "is-my-focus" : ""
      ].filter(Boolean).join(" ");

      return `
      <tr class="${rowClasses}" ${parentCollapsed ? "hidden" : ""} data-focus-key="${escapeHtml(focusKey)}">
        <td class="ticket-col-sno">${serialLabel}</td>
        <td class="task-col">${canEdit ? "" : myFocusButtonHtml(focusKey, { inline: true })}${taskCell}</td>
        <td class="ticket-col-compact ticket-col-priority"><span class="priority-pill priority-${normalizePriority(ticket.Priority) === "80" ? "high" : "low"}">${escapeHtml(formatPriorityLabel(ticket.Priority))}</span></td>
        <td class="ticket-col-compact ticket-col-owner">${escapeHtml(formatTicketAssignees(ticket) || ticket.Owner)}</td>
        <td class="ticket-col-compact ticket-col-raised">${escapeHtml(ticket["Raised By"])}</td>
        <td class="ticket-col-compact ticket-col-status"><span class="status-pill ${statusClass(ticket.Status)}">${escapeHtml(ticket.Status || "Blank")}</span></td>
        <td class="ticket-col-compact ticket-col-date">${formatDate(ticket.Milestone) ? escapeHtml(formatDate(ticket.Milestone)) : "—"}</td>
        <td class="ticket-col-compact ticket-col-date">${escapeHtml(formatDate(ticket["End date"]))}</td>
        ${showCompletedAt ? `<td class="ticket-col-compact ticket-col-date ticket-col-completed-at"><span class="ticket-completed-label">${escapeHtml(formatCompletionStamp(deriveEffectiveCompletionStamp(ticket)))}</span></td>` : ""}
        <td class="ticket-col-compact ticket-col-type"><span class="ticket-type-label">${escapeHtml(ticket.Type)}</span></td>
        <td class="remarks-col">${renderTicketRemarksCell(ticket)}</td>
        ${canEdit ? `
        <td class="actions-col">
          ${renderTicketRowActionsHtml(ticket, {
            unsynced,
            unsyncedKey,
            retrying,
            subtask,
            focusKey
          })}
        </td>` : ""}
      </tr>
    `;
    })
    .join("");

  const loadMoreHtml = remaining > 0 && loadMoreKind
    ? `<tr class="load-more-row"><td colspan="${columnCount}">
        <button class="secondary-button load-more-tickets-button" type="button" data-load-more="${escapeHtml(loadMoreKind)}">
          Show more (${remaining} remaining)
        </button>
      </td></tr>`
    : "";

  const remarksPopoverRestoreRow = (
    isRemarksPopoverOpen()
    && remarksPopoverAnchor
    && bodyEl.contains(remarksPopoverAnchor)
  ) ? Number(remarksPopoverAnchor.dataset.sheetRow) : 0;

  bodyEl.innerHTML = rowsHtml + loadMoreHtml;

  bindTicketEditButtons(bodyEl);
  bindScreenshotPreviewButtons(bodyEl);
  if (remarksPopoverRestoreRow) {
    const nextTrigger = bodyEl.querySelector(
      `.remarks-line-trigger[data-sheet-row="${remarksPopoverRestoreRow}"]`
    );
    if (nextTrigger) openRemarksPopover(nextTrigger);
    else closeRemarksPopover();
  }
  bodyEl.querySelectorAll("[data-load-more]").forEach((button) => {
    button.addEventListener("click", () => {
      const kind = button.dataset.loadMore;
      if (kind === "tickets") {
        ticketTableLimit += TABLE_PAGE_STEP;
        renderTickets({ activeOnly: true, forcePanel: "tickets" });
      } else if (kind === "projects") {
        projectTableLimit += TABLE_PAGE_STEP;
        renderTickets({ activeOnly: true, forcePanel: "projects" });
      }
    });
  });
}

function buildTicketsFromForm(selectedOwners = null, options = {}) {
  const owners = (selectedOwners || getNewTicketOwners()).filter(isSelectableTicketOwner);
  const data = new FormData(form);
  const basePayload = applyTicketNotesToPayload(ticketFromFormData(data), ticketNotesEditor);
  const submissionId = cleanText(options.submissionId) || createSubmissionId();
  const assignees = formatAssignees(owners);
  const owner = primaryOwnerFromAssignees(owners) || cleanText(owners[0]);
  if (!owner) return [];
  const parentCompany = companyFromParentSheetRow(basePayload.parentSheetRow);
  return [normalizeTicket({
    ...basePayload,
    Owner: owner,
    Assignees: assignees || owner,
    Company: parentCompany || basePayload.Company,
    ticketId: createTicketId(),
    submissionId,
    lastUpdated: new Date().toISOString()
  })];
}

function ticketsFromForm() {
  return buildTicketsFromForm();
}

function ticketFromForm() {
  const tickets = ticketsFromForm();
  return tickets[0] || normalizeTicket(applyTicketNotesToPayload(ticketFromFormData(form ? new FormData(form) : new FormData()), ticketNotesEditor));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderSecondaryTicketPanels(tickets) {
  renderPerformance(tickets);
  renderKanbanBoard(tickets);
}

function scheduleSecondaryTicketPanels(tickets) {
  const token = ++secondaryPanelsRenderToken;
  scheduleIdleWork(() => {
    if (token !== secondaryPanelsRenderToken) return;
    renderSecondaryTicketPanels(getValidTickets());
  }, 1800);
}

function renderTickets(options = {}) {
  const scrollState = capturePortalScrollState();
  const tickets = getValidTickets();
  const dataSignature = computeTicketsDataSignature(tickets);
  if (options.skipIfUnchanged && dataSignature === lastRenderedTicketsSignature && !options.force) {
    return;
  }

  const sortKey = ticketSortFilter?.value || DEFAULT_TICKET_SORT;
  const activeTab = options.forcePanel || getActiveTabName();
  const activeOnly = options.activeOnly !== false;
  const deferSecondary = Boolean(options.deferSecondary)
    && activeTab !== "performance"
    && activeTab !== "kanban";
  const deferRecent = options.deferRecent !== false;

  const filterSig = getFilterUiSignature();
  if (filterSig !== lastFilterUiSignature) {
    lastFilterUiSignature = filterSig;
    resetTablePageLimits();
  }

  populateFilterOptionsIfNeeded(tickets);
  populateTicketFormOwnersIfNeeded(tickets);
  updateRaisedBySuggestions(tickets);

  const completed = tickets.filter((ticket) => statusClass(ticket.Status) === "status-completed").length;
  const blocked = tickets.filter((ticket) => statusClass(ticket.Status) === "status-blocked").length;
  const open = tickets.length - completed;
  const completion = tickets.length ? Math.round((completed / tickets.length) * 100) : 0;

  // Lightweight KPI counters — cheap even when dashboard panel is hidden.
  if (totalCount) totalCount.textContent = tickets.length;
  if (progressCount) progressCount.textContent = tickets.filter((ticket) => {
    const cls = statusClass(ticket.Status);
    return cls === "status-progress" || cls === "status-partial";
  }).length;
  if (pendingCount) pendingCount.textContent = tickets.filter((ticket) => ticket.Status === "Not started").length;
  if (completedCount) completedCount.textContent = completed;
  if (openCount) openCount.textContent = open;
  if (blockedCount) blockedCount.textContent = blocked;
  if (completionRate) completionRate.textContent = `${completion}%`;
  if (priorityCount) priorityCount.textContent = tickets.filter((ticket) => normalizePriority(ticket.Priority) === "80").length;
  if (sideTotalCount) sideTotalCount.textContent = tickets.length;
  if (sideOpenCount) sideOpenCount.textContent = open;
  if (sideBlockedCount) sideBlockedCount.textContent = blocked;
  if (dashboardSubtitle) {
    dashboardSubtitle.textContent = DASHBOARD_SUBTITLE;
  }
  if (dashboardWelcomeTitle) {
    const userName = cleanText(Auth.currentUser() && Auth.currentUser().name);
    dashboardWelcomeTitle.textContent = userName ? `Welcome back, ${userName} 👋` : "Welcome back 👋";
  }
  if (dashboardCompletionRing) {
    dashboardCompletionRing.style.setProperty("--completion", completion);
  }
  if (statusPanelTotal) statusPanelTotal.textContent = `${tickets.length} tickets`;
  if (ownerPanelTotal) ownerPanelTotal.textContent = `${tickets.length} tickets`;

  const paintDashboard = !activeOnly || activeTab === "dashboard";
  const paintTickets = !activeOnly || activeTab === "tickets";
  const paintProjects = !activeOnly || activeTab === "projects";
  const paintPresentation = !activeOnly || activeTab === "presentation";
  const paintSecondaryNow = activeTab === "performance" || activeTab === "kanban";

  if (paintDashboard) {
    renderDashboardStatusBreakdown(tickets);
    renderBreakdownList(ownerList, countBy(tickets, "Owner"), tickets.length, "owner");
    renderDashboardMetricTrends(tickets);
    if (deferRecent) {
      const token = ++lastDashboardRecentToken;
      if (dashboardRecentList) {
        dashboardRecentList.innerHTML = '<div class="breakdown-empty">Loading activity…</div>';
      }
      scheduleIdleWork(() => {
        if (token !== lastDashboardRecentToken) return;
        renderDashboardRecent(tickets);
        renderLatestTickets(tickets);
      }, 900);
    } else {
      lastDashboardRecentToken += 1;
      renderDashboardRecent(tickets);
      renderLatestTickets(tickets);
    }
  }

  if (paintTickets) {
    const filteredTickets = getFilteredDisplayedTickets();
    const outsideHoursOnly = isTicketOutsideHoursFilterOn();
    const completedDateOnly = isTicketCompletedDateFilterOn();
    const completedDateRange = completedDateOnly ? getCompletedDateFilterRange() : null;
    const completedDatePhrase = completedDateRange?.phrase || "today";
    const completionListMode = outsideHoursOnly || completedDateOnly;
    if (ticketFilterSummary) {
      const ticketOpenWord = statusFilterIncludesCompleted(ticketStatusFilterPanel) ? "" : "open ";
      const sortLabels = {
        "milestone-open-desc": `Showing ${filteredTickets.length} ${ticketOpenWord}ticket${filteredTickets.length === 1 ? "" : "s"} — today's milestone first, then newest`,
        "sap-status": `Showing ${filteredTickets.length} SAP ticket${filteredTickets.length === 1 ? "" : "s"} — completed, then in progress, then not started`,
        "infra-status": `Showing ${filteredTickets.length} Infra ticket${filteredTickets.length === 1 ? "" : "s"} — completed, then in progress, then not started`
      };
      const defaultLabel = filteredTickets.length === tickets.length
        ? `Showing ${tickets.length} ticket${tickets.length === 1 ? "" : "s"} sorted by date`
        : `Showing ${filteredTickets.length} of ${tickets.length} tickets`;
      const outsideLabel = filteredTickets.length
        ? `Showing ${filteredTickets.length} completed outside office hours (before 8:00, at/after 5:30, or marked)`
        : "No tickets completed outside office hours";
      const completedDateLabel = filteredTickets.length
        ? `Showing ${filteredTickets.length} ticket${filteredTickets.length === 1 ? "" : "s"} completed ${completedDatePhrase} (newest first)`
        : `No tickets completed ${completedDatePhrase}`;

      const focusModeOn = isMyFocusModeOn();
      const focusTotal = focusModeOn ? tickets.filter(isMyFocusTicket).length : 0;
      const focusHidden = Math.max(0, focusTotal - filteredTickets.length);
      const focusLabel = `Showing ${filteredTickets.length} focus ticket${filteredTickets.length === 1 ? "" : "s"}`
        + (focusHidden ? ` — ${focusHidden} more hidden by other filters` : "");

      const completionSummary = outsideHoursOnly
        ? outsideLabel
        : (completedDateOnly ? completedDateLabel : "");
      ticketFilterSummary.textContent = completionSummary
        ? (focusModeOn ? `${completionSummary} (My Focus only)` : completionSummary)
        : (focusModeOn ? focusLabel : (sortLabels[sortKey] || defaultLabel));
    }
    const focusModeOn = isMyFocusModeOn();
    renderTicketTable(filteredTickets, {
      pageLimit: ticketTableLimit,
      loadMoreKind: "tickets",
      collapsePanel: "tickets",
      showCompletedAt: completionListMode,
      keepAllRows: completionListMode,
      focusMode: focusModeOn,
      emptyMessage: outsideHoursOnly
        ? "No completed tickets outside office hours."
        : (completedDateOnly
          ? `No tickets completed ${completedDatePhrase}.`
          : (focusModeOn
            ? (getMyFocusCount()
              ? "No focus tickets match the current filters."
              : "No focus tickets yet. Click ☆ on a ticket row to add it to My Focus.")
            : ""))
    });
  }

  if (paintProjects) {
    const projectTickets = getProjectTickets(tickets);
    const filteredProjects = getFilteredDisplayedProjectTickets();
    const projectSortKey = projectSortFilter?.value || DEFAULT_TICKET_SORT;
    if (projectFilterSummary) {
      const projectOpenWord = statusFilterIncludesCompleted(projectStatusFilterPanel) ? "" : "open ";
      const projectSortLabels = {
        "milestone-open-desc": `Showing ${filteredProjects.length} ${projectOpenWord}project${filteredProjects.length === 1 ? "" : "s"} — today's milestone first`,
        "important-remarks-first": `Showing ${filteredProjects.length} ${projectOpenWord}project${filteredProjects.length === 1 ? "" : "s"} — important remarks first`,
        "sap-status": `Showing ${filteredProjects.length} SAP project${filteredProjects.length === 1 ? "" : "s"}`,
        "infra-status": `Showing ${filteredProjects.length} Infra project${filteredProjects.length === 1 ? "" : "s"}`
      };
      projectFilterSummary.textContent = projectSortLabels[projectSortKey]
        || (filteredProjects.length === projectTickets.length
          ? `Showing ${projectTickets.length} SAP, Infra & MOM project${projectTickets.length === 1 ? "" : "s"}`
          : `Showing ${filteredProjects.length} of ${projectTickets.length} projects`);
    }
    renderTicketTable(filteredProjects, {
      bodyEl: projectRows,
      tableEl: projectTable,
      actionsHeaderEl: projectActionsHeader,
      emptyMessage: "No SAP, Infra, or MOM project works match the current filters.",
      highlightImportantRemarks: true,
      pageLimit: projectTableLimit,
      loadMoreKind: "projects",
      collapsePanel: "projects"
    });
  }

  if (paintPresentation) {
    renderPresentationView(tickets);
  }

  if (paintSecondaryNow) {
    secondaryPanelsRenderToken += 1;
    renderSecondaryTicketPanels(tickets);
  } else if (deferSecondary) {
    scheduleSecondaryTicketPanels(tickets);
  } else if (!activeOnly) {
    secondaryPanelsRenderToken += 1;
    renderSecondaryTicketPanels(tickets);
  }

  refreshMyFocusFromTickets(tickets);
  lastRenderedTicketsSignature = dataSignature;
  restorePortalScrollState(scrollState);
  window.requestAnimationFrame(() => restorePortalScrollState(scrollState));
}

function applyCreatedTicketSyncResult(localTicket, result = {}) {
  const identity = ticketIdentityKey(localTicket);
  const localId = ticketStableId(localTicket);
  const submissionId = cleanText(localTicket.submissionId);
  const notes = String(result.notes || "").trim();
  const sheetRow = Number(result.sheetRow) || 0;
  const hasDriveLinks = notes && extractDriveLinksFromNotes({ Notes: notes, Remarks: notes }).length > 0;
  let matchedUnsynced = false;

  const tickets = readTickets().map((ticket) => {
    const sameSubmission = submissionId && cleanText(ticket.submissionId) === submissionId;
    const sameId = localId && ticketStableId(ticket) === localId;
    const sameIdentity = !localId && !submissionId && ticketIdentityKey(ticket) === identity;
    if (!sameSubmission && !sameId && !sameIdentity) return ticket;
    // Only apply create results to unsynced local clones — never overwrite an
    // existing sheet row that shares Task||Owner (e.g. after Duplicate).
    if (Number(ticket.sheetRow) > 0) return ticket;
    if (matchedUnsynced) return ticket;
    matchedUnsynced = true;

    const notesHtml = hasDriveLinks
      ? buildNotesHtmlFromDriveLinks({ Notes: notes, Remarks: notes })
      : ticket.NotesHtml;

    const next = normalizeTicket({
      ...ticket,
      sheetRow: sheetRow || ticket.sheetRow,
      ticketId: cleanText(result.ticketId) || ticketStableId(ticket) || localId,
      Status: reconcileSyncedTicketStatus(ticket, result, ticket),
      Notes: notes || ticket.Notes,
      Remarks: notes || ticket.Remarks,
      NotesHtml: notesHtml,
      Milestone: coalesceSyncValue(ticket.Milestone, result.milestone),
      "Start date": coalesceSyncValue(ticket["Start date"], result.startDate),
      "End date": coalesceSyncValue(ticket["End date"], result.endDate),
      lastUpdated: cleanText(result.lastUpdated) || ticket.lastUpdated,
      closedOn: isTicketCompleted({ Status: reconcileSyncedTicketStatus(ticket, result, ticket) })
        ? (completionTimestampHasTime(result.closedOn) ? cleanText(result.closedOn) : (ticket.closedOn || ""))
        : ""
    });

    // Keep pending until mergeTicketFromSheet sees the new row on GET.
    const trackedPending = normalizePendingFieldsList(
      ticket.pendingFields?.length ? ticket.pendingFields : PENDING_SYNC_FIELD_KEYS
    );
    return normalizeTicket({
      ...next,
      pendingSheetSync: ticket.pendingSheetSync || Date.now(),
      pendingFields: trackedPending
    });
  });

  writeTickets(tickets);
}

async function queueBackgroundScreenshotSync(tickets) {
  const pending = tickets
    .map((ticket) => getValidTickets().find((entry) => ticketIdentityKey(entry) === ticketIdentityKey(ticket)) || ticket)
    .filter((ticket) => ticket.sheetRow && ticketHasLocalScreenshotsOnly(ticket));

  if (!pending.length) return;

  for (const ticket of pending) {
    await autoUploadTicketScreenshots(ticket);
  }

  renderTickets();
}

async function sendToSheet(ticket, options = {}) {
  if (!SHEET_WEB_APP_URL) {
    setStatus("", "Saved locally. Sync is not configured.");
    return { synced: false };
  }

  if (!cleanText(ticket.Owner)) {
    throw new Error("Owner is required before syncing.");
  }

  // A row that already exists must update. Never fall through to create.
  if (Number(ticket.sheetRow) >= 2) {
    return sendTicketUpdateToSheet(ticket);
  }

  const result = await postToSheetWithResponse(buildTicketSheetPayload(ticket, options), {
    expectedTicket: ticket
  });
  if (!result?.ok) {
    throw new Error(result?.error || "Ticket submit failed.");
  }

  if (ticket.sheetRow) {
    applyTicketSyncResult(ticket.sheetRow, result, ticket);
  } else {
    applyCreatedTicketSyncResult(ticket, result);
  }

  return { synced: true, ...result };
}

// A create that never got a sheet row lives only in this browser. Keep it
// visible, retry it, and let the user discard it — never leave a silent ghost.
const UNSYNCED_CREATE_MIN_AGE_MS = 45000;
const UNSYNCED_CREATE_RETRY_GAP_MS = 120000;
const unsyncedCreateLastAttempt = new Map();
let unsyncedCreateRetryInFlight = false;
let unsyncedCreateRetryTimer = 0;

function isUnsyncedLocalTicket(ticket) {
  return Boolean(ticket
    && cleanText(ticket.Task)
    && !Number(ticket.sheetRow)
    && cleanText(ticket.Status) !== SOFT_DELETED_STATUS);
}

function unsyncedTicketKey(ticket) {
  return ticketStableId(ticket) || cleanText(ticket?.submissionId) || ticketIdentityKey(ticket || {});
}

function findUnsyncedLocalTicket(key) {
  const wanted = cleanText(key);
  if (!wanted) return null;
  return readTickets().map(normalizeTicket)
    .find((ticket) => isUnsyncedLocalTicket(ticket) && unsyncedTicketKey(ticket) === wanted) || null;
}

function ensureUnsyncedTicketId(ticket) {
  if (ticketStableId(ticket)) return ticket;
  const key = unsyncedTicketKey(ticket);
  const ticketId = createTicketId();
  let updated = null;
  writeTickets(readTickets().map((entry) => {
    if (updated || !isUnsyncedLocalTicket(entry) || unsyncedTicketKey(entry) !== key) return entry;
    updated = normalizeTicket({ ...entry, ticketId });
    return updated;
  }));
  return updated || normalizeTicket({ ...ticket, ticketId });
}

function isPendingSheetUpdateTicket(ticket) {
  return Boolean(
    ticket
    && Number(ticket.sheetRow) >= 2
    && Number(ticket.pendingSheetSync) > 0
    && cleanText(ticket.Status) !== SOFT_DELETED_STATUS
  );
}

let pendingUpdateRetryInFlight = false;
const pendingUpdateLastAttempt = new Map();
const PENDING_UPDATE_RETRY_GAP_MS = 45000;

function scheduleUnsyncedTicketRetry(delayMs = 1500) {
  if (!SHEET_WEB_APP_URL) return;
  if (unsyncedCreateRetryTimer) window.clearTimeout(unsyncedCreateRetryTimer);
  unsyncedCreateRetryTimer = window.setTimeout(() => {
    unsyncedCreateRetryTimer = 0;
    flushPendingTicketSyncs().catch((error) => console.error(error));
  }, delayMs);
}

async function retryPendingTicketUpdates({ force = false } = {}) {
  if (!SHEET_WEB_APP_URL) return { attempted: 0, saved: 0 };
  if (pendingUpdateRetryInFlight) return { attempted: 0, saved: 0, busy: true };
  if (!force && isTicketSaveInFlight()) {
    scheduleUnsyncedTicketRetry(20000);
    return { attempted: 0, saved: 0, deferred: true };
  }

  const now = Date.now();
  // Pending with no field list has nothing to send (merge treats it the same way).
  // Replaying it would push this tab's whole row over newer sheet values.
  readTickets().map(normalizeTicket)
    .filter((ticket) => isPendingSheetUpdateTicket(ticket) && !ticket.pendingFields.length)
    .forEach((ticket) => {
      try {
        updateLocalTicket(ticket, { allowCreate: false, clearPendingSync: true });
      } catch (error) {
        console.warn("Could not clear empty pending sync", error);
      }
    });
  const candidates = readTickets().map(normalizeTicket).filter((ticket) => {
    if (!isPendingSheetUpdateTicket(ticket)) return false;
    if (!ticket.pendingFields.length) return false;
    if (!cleanText(ticket.Owner)) return false;
    if (force) return true;
    const key = String(Number(ticket.sheetRow) || ticketStableId(ticket) || ticketIdentityKey(ticket));
    const last = pendingUpdateLastAttempt.get(key) || 0;
    return now - last >= PENDING_UPDATE_RETRY_GAP_MS;
  });
  if (!candidates.length) return { attempted: 0, saved: 0 };

  pendingUpdateRetryInFlight = true;
  let saved = 0;
  let failed = 0;
  try {
    for (const ticket of candidates) {
      const key = String(Number(ticket.sheetRow) || ticketStableId(ticket) || ticketIdentityKey(ticket));
      pendingUpdateLastAttempt.set(key, Date.now());
      try {
        await sendTicketUpdateToSheet(ticket, { useLiveLocal: true });
        saved += 1;
        pendingUpdateLastAttempt.delete(key);
      } catch (error) {
        failed += 1;
        console.error("Retry update failed for pending ticket", key, error);
      }
    }
  } finally {
    pendingUpdateRetryInFlight = false;
  }

  if (saved) renderTickets({ force: true, activeOnly: true });
  return { attempted: candidates.length, saved, failed };
}

async function flushPendingTicketSyncs(options = {}) {
  const creates = await retryUnsyncedTicketCreates(options);
  const updates = await retryPendingTicketUpdates(options);
  if ((creates.failed || updates.failed) && !options.force) {
    scheduleUnsyncedTicketRetry(30000);
  }
  return { creates, updates };
}

async function queueBackgroundTicketSheetUpdate(sheetTicket, { hasPendingAttachments = false, sheetRow = 0 } = {}) {
  if (!SHEET_WEB_APP_URL) {
    setStatus("", "Saved locally. Sync is not configured.");
    return { synced: false };
  }
  try {
    await sendTicketUpdateToSheet(sheetTicket);
    if (resolveTicketRecurrenceValue(sheetTicket)) {
      clearLocalSeriesRecurrenceExcept(sheetTicket);
    }
    if (hasPendingAttachments) {
      const attachmentsSaved = await verifyDriveUploadAfterSave(sheetRow || Number(sheetTicket.sheetRow) || 0);
      if (!attachmentsSaved) {
        setStatus("error", "Saved — screenshot upload still pending; will retry");
        scheduleUnsyncedTicketRetry(5000);
        return { synced: true, attachmentsPending: true };
      }
    }
    renderTickets({ force: true, activeOnly: true });
    return { synced: true };
  } catch (error) {
    console.error(error);
    scheduleUnsyncedTicketRetry(3000);
    setStatus("error", `${friendlySheetSyncError(error)} — kept locally, will retry`);
    return { synced: false, error };
  }
}

async function retryUnsyncedTicketCreates({ onlyKey = "", force = false } = {}) {
  if (!SHEET_WEB_APP_URL) return { attempted: 0, saved: 0 };
  if (unsyncedCreateRetryInFlight) return { attempted: 0, saved: 0, busy: true };
  if (!force && isTicketSaveInFlight()) {
    scheduleUnsyncedTicketRetry(20000);
    return { attempted: 0, saved: 0, deferred: true };
  }

  const now = Date.now();
  const candidates = readTickets().map(normalizeTicket).filter((ticket) => {
    if (!isUnsyncedLocalTicket(ticket)) return false;
    if (!cleanText(ticket.Owner)) return false;
    const key = unsyncedTicketKey(ticket);
    if (onlyKey) return key === onlyKey;
    if (force) return true;
    const pending = Number(ticket.pendingSheetSync) || 0;
    if (pending && now - pending < UNSYNCED_CREATE_MIN_AGE_MS) return false;
    const last = unsyncedCreateLastAttempt.get(key) || 0;
    return now - last >= UNSYNCED_CREATE_RETRY_GAP_MS;
  });
  if (!candidates.length) return { attempted: 0, saved: 0 };

  unsyncedCreateRetryInFlight = true;
  let saved = 0;
  let failed = 0;
  try {
    for (const candidate of candidates) {
      const ticket = ensureUnsyncedTicketId(candidate);
      const key = unsyncedTicketKey(ticket);
      unsyncedCreateLastAttempt.set(key, Date.now());
      try {
        const result = await sendNewTicketsToSheet([normalizeTicket({
          ...ticket,
          pendingSheetSync: Date.now(),
          pendingFields: PENDING_SYNC_FIELD_KEYS.slice()
        })]);
        const outcome = Array.isArray(result?.outcomes) ? result.outcomes[0] : null;
        if (result?.synced === false || outcome?.ok === false) {
          failed += 1;
        } else {
          saved += 1;
          unsyncedCreateLastAttempt.delete(key);
        }
      } catch (error) {
        failed += 1;
        console.error("Retry save failed for unsynced ticket", key, error);
      }
    }
  } finally {
    unsyncedCreateRetryInFlight = false;
  }

  renderTickets({ force: true });
  if (saved && !failed) {
    setStatus("online", saved === 1 ? "Unsaved ticket saved to Google Sheets" : `${saved} unsaved tickets saved to Google Sheets`);
  } else if (failed) {
    setStatus("error", failed === 1
      ? "1 ticket is still not saved to Google Sheets. Use Retry save on its row."
      : `${failed} tickets are still not saved to Google Sheets. Use Retry save on their rows.`);
  }
  return { attempted: candidates.length, saved, failed };
}

async function retryUnsyncedTicketFromRow(key, button) {
  if (!Auth.hasPermission("createTicket") && !canEditTickets()) {
    alert("You do not have permission to save tickets.");
    return;
  }
  const ticket = findUnsyncedLocalTicket(key);
  if (!ticket) {
    renderTickets({ force: true });
    return;
  }
  if (button) {
    button.disabled = true;
    button.classList.add("is-syncing");
  }
  setStatus("", `Saving "${ticket.Task}" to Google Sheets...`);
  const result = await retryUnsyncedTicketCreates({ onlyKey: unsyncedTicketKey(ticket), force: true });
  if (result.busy) {
    setStatus("", "A save is already running. Try again in a moment.");
    if (button) {
      button.disabled = false;
      button.classList.remove("is-syncing");
    }
  }
}

function discardUnsyncedTicketFromRow(key) {
  const ticket = findUnsyncedLocalTicket(key);
  if (!ticket) {
    renderTickets({ force: true });
    return;
  }
  const ok = window.confirm(
    `"${ticket.Task}" was never saved to Google Sheets. It only exists in this browser.\n\nRemove it from this browser?`
  );
  if (!ok) return;
  let removed = false;
  writeTickets(readTickets().filter((entry) => {
    if (removed) return true;
    const match = isUnsyncedLocalTicket(normalizeTicket(entry)) && unsyncedTicketKey(normalizeTicket(entry)) === key;
    if (match) removed = true;
    return !match;
  }));
  unsyncedCreateLastAttempt.delete(key);
  setStatus("online", "Unsaved ticket removed from this browser");
  renderTickets({ force: true });
}

async function sendNewTicketsToSheet(tickets, onProgress) {
  if (!SHEET_WEB_APP_URL) {
    setStatus("", "Saved locally. Sync is not configured.");
    return { synced: false };
  }

  let uploadedTotal = 0;
  const outcomes = [];
  const creates = [];
  for (const ticket of tickets) {
    if (Number(ticket.sheetRow) >= 2) {
      const updated = await sendTicketUpdateToSheet(ticket);
      outcomes.push(updated);
      uploadedTotal += Number(updated?.uploadedCount) || 0;
    } else {
      creates.push(ticket);
    }
  }
  if (!creates.length) {
    return { synced: true, uploadedCount: uploadedTotal, count: tickets.length, outcomes };
  }

  // Defer Drive uploads on create so Apps Script can return after writing rows.
  const createOptions = { deferAttachments: true };

  if (creates.length > 1) {
    onProgress?.(0, creates.length);
    const result = await postToSheetWithResponse({
      action: "createTickets",
      tickets: creates.map((ticket) => buildTicketSheetPayload(ticket, createOptions))
    }, {
      expectedTicket: creates.length === 1 ? creates[0] : null
    });

    if (!result?.ok && !Array.isArray(result?.results)) {
      throw new Error(result?.error || "Ticket submit failed.");
    }

    const items = Array.isArray(result.results) ? result.results : [];
    let successCount = 0;
    let failCount = 0;
    items.forEach((item, index) => {
      if (item?.ok === false) {
        failCount += 1;
        outcomes.push(item);
        return;
      }
      applyCreatedTicketSyncResult(creates[index], item);
      uploadedTotal += Number(item?.uploadedCount) || 0;
      outcomes.push(item);
      successCount += 1;
    });
    onProgress?.(creates.length - 1, creates.length);
    if (!successCount && failCount) {
      throw new Error(result?.error || items.find((item) => item?.error)?.error || "Ticket submit failed.");
    }
    if (failCount) {
      setStatus("error", `Saved ${successCount} of ${creates.length} tickets — retry failed ones`);
    }
  } else {
    const ticket = creates[0];
    if (!cleanText(ticket.Owner)) {
      throw new Error("Each ticket must have an owner before syncing.");
    }
    onProgress?.(0, 1);
    const result = await sendToSheet(ticket, createOptions);
    uploadedTotal += Number(result?.uploadedCount) || 0;
    outcomes.push(result);
    onProgress?.(0, 1);
  }

  return { synced: true, uploadedCount: uploadedTotal, count: tickets.length, outcomes };
}

function applyRemoteTicketsPayload(payload) {
  if (!payload || payload.ok === false) {
    throw new Error(payload?.error || "Refresh failed.");
  }

  if (payload.users?.length) {
    const localUsers = Auth.readUsers();
    const remoteUsers = payload.users.map((user) => Auth.normalizeUser(user));
    // preferRemote=true: sheet wins field values; membership rules in mergeUsers
    // drop stale local-only users so ticket refresh cannot resurrect deletes.
    const merged = Auth.mergeUsers(localUsers, remoteUsers, true);
    Auth.saveUsers(merged);
    if (Auth.needsUserSheetPush_(merged, remoteUsers)) {
      Auth.syncUsersToSheet(merged).catch(() => {});
    }
    renderUsers();
  }

  if (payload.hierarchy?.length) {
    writeHierarchyRows(normalizeHierarchyRows(payload.hierarchy));
  }

  const notesOmitted = Boolean(payload.notesOmitted || payload.lite);
  // Raw sheet rows — merge happens once in mergeRemoteTicketsWithLocal (Map lookup).
  return (payload.tickets || []).map((ticket, index) => ({
    ...ticket,
    sheetRow: ticket.sheetRow ?? index + 2,
    notesOmitted: notesOmitted || Boolean(ticket.notesOmitted)
  }));
}

function firstSuccessfulPromise(promises, fallbackMessage) {
  return new Promise((resolve, reject) => {
    let pending = promises.length;
    let lastError = null;
    if (!pending) {
      reject(new Error(fallbackMessage || "Request failed."));
      return;
    }
    promises.forEach((promise) => {
      Promise.resolve(promise).then(resolve, (error) => {
        lastError = error;
        pending -= 1;
        if (pending === 0) {
          reject(lastError || new Error(fallbackMessage || "Request failed."));
        }
      });
    });
  });
}

function fetchTicketsViaHttp(timeoutMs, options = {}) {
  if (!SHEET_WEB_APP_URL) {
    return Promise.reject(new Error("Sync is not configured."));
  }

  const separator = SHEET_WEB_APP_URL.includes("?") ? "&" : "?";
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  let timer = null;
  const lite = options.lite ? "&lite=1" : "";

  const request = fetch(`${SHEET_WEB_APP_URL}${separator}compact=1${lite}`, {
    method: "GET",
    redirect: "follow",
    credentials: "omit",
    cache: "no-store",
    signal: controller ? controller.signal : undefined
  }).then(async (response) => {
    const text = await response.text();
    return parseAppsScriptResponseText(text);
  });

  if (!(timeoutMs > 0)) {
    return request;
  }

  const timeoutPromise = new Promise((_, reject) => {
    timer = window.setTimeout(() => {
      try {
        controller?.abort();
      } catch {
        // ignore
      }
      reject(new Error("Ticket refresh timed out."));
    }, timeoutMs);
  });

  return Promise.race([request, timeoutPromise]).finally(() => {
    if (timer) window.clearTimeout(timer);
  });
}

function fetchTicketsViaJsonp(timeoutMs, options = {}) {
  return new Promise((resolve, reject) => {
    if (!SHEET_WEB_APP_URL) {
      reject(new Error("Sync is not configured."));
      return;
    }

    const callbackName = `handleSheetTickets_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const script = document.createElement("script");
    const separator = SHEET_WEB_APP_URL.includes("?") ? "&" : "?";
    const lite = options.lite ? "&lite=1" : "";
    let settled = false;
    let timer = null;
    const cleanup = () => {
      if (timer) window.clearTimeout(timer);
      delete window[callbackName];
      script.remove();
    };

    window[callbackName] = (payload) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(payload);
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("Could not load ticket data."));
    };

    // compact=1 omits assets/documents/procurement and trims heavy note payloads.
    // lite=1 skips TaskAudit join (requires redeployed full-merged script).
    // Requires Apps Script redeploy of google-apps-script-full-merged.gs; older
    // deployments ignore the flag and still return a full payload.
    script.src = `${SHEET_WEB_APP_URL}${separator}callback=${callbackName}&compact=1${lite}`;
    document.body.appendChild(script);

    if (timeoutMs > 0) {
      timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error("Ticket refresh timed out."));
      }, timeoutMs);
    }
  });
}

function hasLocalTicketsCache() {
  try {
    const tickets = readTickets();
    return Array.isArray(tickets) && tickets.some((ticket) => cleanText(ticket?.Task));
  } catch {
    return false;
  }
}

function setTicketRefreshFailureStatus(options = {}) {
  const silent = Boolean(options.silent);
  const hasCache = hasLocalTicketsCache();
  if (silent && !options.forceStatus) return hasCache;
  if (hasCache) {
    setStatus("warning", "Using cached tickets");
    return true;
  }
  setStatus("error", "Could not refresh tickets");
  return false;
}

function loadSheetTickets(options = {}) {
  if (!SHEET_WEB_APP_URL) {
    return Promise.reject(new Error("Sync is not configured."));
  }

  // Apps Script cold starts + redirects are routinely >20s on phones.
  const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 35000;
  const retries = Math.max(0, Number.isFinite(Number(options.retries)) ? Number(options.retries) : 2);
  const backoffMs = [400, 1000, 1800];
  const fetchOptions = { lite: Boolean(options.lite) };

  const fetchOnce = async () => {
    // Prefer a single HTTP GET. Racing HTTP+JSONP doubled Apps Script load and
    // made refreshes slower under contention. Fall back to JSONP only on failure.
    let payload;
    try {
      payload = await fetchTicketsViaHttp(timeoutMs, fetchOptions);
    } catch (httpError) {
      payload = await fetchTicketsViaJsonp(Math.min(timeoutMs, 25000), fetchOptions);
    }
    return applyRemoteTicketsPayload(payload);
  };

  const runWithRetries = async () => {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await fetchOnce();
      } catch (error) {
        lastError = error;
        // Failed refresh must never clear cached tickets — writeTickets is only
        // called after a successful remote merge in refreshFromSheet.
        if (attempt < retries) {
          await sleepMs(backoffMs[Math.min(attempt, backoffMs.length - 1)]);
        }
      }
    }
    throw lastError || new Error("Could not load ticket data.");
  };

  return runWithRetries();
}

async function refreshFromSheet(options = {}) {
  if (!SHEET_WEB_APP_URL) {
    if (!options.silent) setStatus("", "Sync not configured");
    return false;
  }

  if (!options.silent) setStatus("", "Refreshing tickets...");

  try {
    // Capture open-form date edits as pending before the network round-trip returns,
    // so a slow refresh cannot wipe Milestone Today typed in the Edit modal.
    stampOpenEditDirtyDatesOntoLiveTickets();
    const remoteTickets = await loadSheetTickets(options);
    reconcileDeletedTicketTombstones(remoteTickets);
    // Milestone rollover is server-only (Apps Script hourly/day job): yesterday → today
    // for open tickets. Do not auto-bump on client load — that mass-overwrote history.
    stampOpenEditDirtyDatesOntoLiveTickets();
    let tickets = mergeRemoteTicketsWithLocal(remoteTickets);
    // Re-apply any pending edits that landed while the GET was in flight (M button race).
    tickets = reapplyNewerLocalPendingEdits(tickets);
    const nextSignature = computeTicketsDataSignature(tickets);
    const dataChanged = nextSignature !== lastRenderedTicketsSignature;
    writeTickets(tickets);
    healChildCompaniesFromParents({ sync: true });
    // Edit modal owns its date inputs while open. Never re-populate from the merged
    // store after refresh — only mirror the live form values onto the backing model.
    if (isTicketEditModalOpen() && activeEditTicket && ticketEditForm) {
      ["Start date", "End date", "Milestone"].forEach((fieldName) => {
        const liveValue = ticketEditForm.elements?.[fieldName]?.value;
        if (liveValue == null) return;
        syncActiveEditTicketDateField(fieldName, liveValue);
        if (
          isTicketEditFieldDirty(fieldName)
          || liveValue !== toInputDateValue(activeEditOriginalDates?.[fieldName] || "")
        ) {
          markTicketEditFieldDirty(fieldName);
        }
      });
    }
    if (dataChanged) {
      lastFilterTicketSignature = "";
      lastProjectFilterTicketSignature = "";
    }
    lastSheetRefreshAt = Date.now();
    if (dataChanged || options.forceRender) {
      scheduleRenderTickets({
        deferSecondary: Boolean(options.deferSecondary),
        activeOnly: true,
        deferRecent: true,
        immediate: Boolean(options.immediateRender)
      });
    }
    if (!options.silent) setStatus("online", `Loaded ${tickets.length} tickets`);
    if (tickets.some((ticket) => isUnsyncedLocalTicket(ticket) || isPendingSheetUpdateTicket(ticket))) {
      scheduleUnsyncedTicketRetry();
    }

    if (!options.skipScreenshotSync) {
      const syncPromise = syncPendingScreenshotsToDrive(getValidTickets());
      if (options.deferScreenshotSync) {
        syncPromise.catch((error) => console.error(error));
      } else {
        await syncPromise;
      }
    }
    return true;
  } catch (error) {
    setTicketRefreshFailureStatus({ silent: options.silent });
    console.error(error);
    return false;
  }
}

const AUTO_REFRESH_INTERVAL_MS = 180000;
const AUTO_REFRESH_IDLE_INTERVAL_MS = 360000;
const AUTO_REFRESH_HIDDEN_POLL_MS = 900000;
const AUTO_REFRESH_MIN_GAP_MS = 60000;
const AUTO_REFRESH_IDLE_AFTER_MS = 120000;
const AUTO_REFRESH_FULL_EVERY_N = 6;
let autoRefreshInProgress = false;
let autoRefreshTickCount = 0;
let autoRefreshTimerId = 0;
let lastUserActivityAt = Date.now();

function markPortalUserActivity() {
  lastUserActivityAt = Date.now();
}

function isTicketSaveInFlight() {
  return Boolean(
    ticketEditSubmitInFlight
    || ticketEditDeleteInFlight
    || screenshotSyncInProgress
    || presentationDragMoveInFlight
    || form?.classList.contains("ticket-form-submitting")
    || ticketEditForm?.classList.contains("ticket-form-submitting")
  );
}

function isAnyModalOpen() {
  return Boolean(
    (ticketCreateModal && !ticketCreateModal.hidden)
    || (ticketEditModal && !ticketEditModal.hidden)
    || (screenshotPreviewModal && !screenshotPreviewModal.hidden)
    || (document.querySelector("#procurementItemModal") && !document.querySelector("#procurementItemModal").hidden)
    || (document.querySelector("#procurementQuotesModal") && !document.querySelector("#procurementQuotesModal").hidden)
  );
}

function hasRecentPendingTicketSync() {
  const now = Date.now();
  return getValidTickets().some((ticket) => {
    const pending = Number(ticket.pendingSheetSync) || 0;
    return pending > 0 && (now - pending < PENDING_SYNC_TTL_MS);
  });
}

function getAutoRefreshDelayMs() {
  if (document.hidden) return AUTO_REFRESH_HIDDEN_POLL_MS;
  if ((Date.now() - lastUserActivityAt) >= AUTO_REFRESH_IDLE_AFTER_MS) {
    return AUTO_REFRESH_IDLE_INTERVAL_MS;
  }
  return AUTO_REFRESH_INTERVAL_MS;
}

function scheduleNextAutoRefresh(delayMs) {
  if (autoRefreshTimerId) {
    window.clearTimeout(autoRefreshTimerId);
    autoRefreshTimerId = 0;
  }
  const wait = Math.max(5000, Number(delayMs) || getAutoRefreshDelayMs());
  autoRefreshTimerId = window.setTimeout(() => {
    autoRefreshTimerId = 0;
    autoRefreshTickets().then((result) => {
      const nextDelay = result === "deferred"
        ? 20000
        : (result === "gap" ? AUTO_REFRESH_MIN_GAP_MS : getAutoRefreshDelayMs());
      scheduleNextAutoRefresh(nextDelay);
    });
  }, wait);
}

async function autoRefreshTickets() {
  if (!SHEET_WEB_APP_URL) return "skip";
  if (document.hidden) return "hidden";
  if (autoRefreshInProgress || bootRefreshInProgress) return "busy";
  if (isAnyModalOpen() || isTicketSaveInFlight()) return "deferred";
  // Do not skip auto-refresh when other tickets are pending — mergeTicketFromSheet
  // already preserves only the fields this client is still syncing per ticket.
  if (lastSheetRefreshAt && (Date.now() - lastSheetRefreshAt) < AUTO_REFRESH_MIN_GAP_MS) return "gap";

  autoRefreshInProgress = true;
  autoRefreshTickCount += 1;
  // Prefer lite polls (skip Notes + audit). Occasional full compact keeps remarks
  // / Performance dates fresh without constant sheet weight.
  const useLite = (autoRefreshTickCount % AUTO_REFRESH_FULL_EVERY_N) !== 0;
  try {
    const ok = await refreshFromSheet({
      skipScreenshotSync: true,
      deferSecondary: true,
      silent: true,
      lite: useLite,
      retries: 1,
      timeoutMs: useLite ? 25000 : 35000
    });
    if (ok) {
      setStatus("online", `Auto-refreshed at ${new Date().toLocaleTimeString()}`);
      return "ok";
    }
    // Keep local board usable; avoid flipping a transient blip into a hard error.
    setTicketRefreshFailureStatus({ forceStatus: true });
    return "fail";
  } finally {
    autoRefreshInProgress = false;
  }
}

function initAutoRefresh() {
  if (!SHEET_WEB_APP_URL) return;
  const activityEvents = ["pointerdown", "keydown", "touchstart", "scroll"];
  activityEvents.forEach((eventName) => {
    document.addEventListener(eventName, markPortalUserActivity, { passive: true, capture: true });
  });
  // Skip an immediate tick right after boot refresh; then adapt interval to idle/hidden.
  scheduleNextAutoRefresh(AUTO_REFRESH_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      scheduleNextAutoRefresh(AUTO_REFRESH_HIDDEN_POLL_MS);
      return;
    }
    markPortalUserActivity();
    scheduleUnsyncedTicketRetry(800);
    autoRefreshTickets().then((result) => {
      const delay = result === "deferred" ? 20000 : getAutoRefreshDelayMs();
      scheduleNextAutoRefresh(delay);
    });
  });
  window.addEventListener("online", () => {
    setStatus("online", "Back online — syncing pending tickets…");
    scheduleUnsyncedTicketRetry(500);
  });
}

async function softRefreshAfterLocalPaint() {
  if (!SHEET_WEB_APP_URL || bootRefreshInProgress) return;

  bootRefreshInProgress = true;
  setStatus("", "Refreshing tickets...");
  try {
    await yieldToUi();
    const [ticketsOk] = await Promise.all([
      refreshFromSheet({
        skipScreenshotSync: true,
        deferSecondary: true,
        silent: true
      }),
      refreshUsersFromSheet()
    ]);
    if (ticketsOk) {
      const count = getValidTickets().length;
      setStatus("online", count ? `Loaded ${count} tickets` : "Synced");
      scheduleIdleWork(() => {
        syncPendingScreenshotsToDrive(getValidTickets()).catch((error) => console.error(error));
      }, 2500);
    } else {
      setTicketRefreshFailureStatus({ forceStatus: true });
    }
  } catch (error) {
    setTicketRefreshFailureStatus({ forceStatus: true });
    console.error(error);
  } finally {
    bootRefreshInProgress = false;
  }
}

function statusFilterIncludesCompleted(panel) {
  if (!panel) return false;
  return getMultiFilterValues(panel).some((status) => statusClass(status) === "status-completed");
}

function getFilteredDisplayedTickets() {
  const search = cleanText(ticketSearchFilter?.value);
  const outsideHoursOnly = isTicketOutsideHoursFilterOn();
  const completedDateOnly = isTicketCompletedDateFilterOn();
  const filtered = applyTicketFilters(getValidTickets());
  if (outsideHoursOnly) {
    const outsideHoursTickets = filtered
      .filter((ticket) => completionOutsideOffice(ticket))
      .sort((a, b) => ticketCompletionSortKey(b).localeCompare(ticketCompletionSortKey(a)));
    lastOutsideHoursSheetRows = new Set(
      outsideHoursTickets.map((ticket) => Number(ticket.sheetRow)).filter((row) => row > 0)
    );
    return outsideHoursTickets;
  }
  if (completedDateOnly) {
    lastOutsideHoursSheetRows = new Set();
    return filtered
      .filter((ticket) => isTicketCompletedInActiveDateFilter(ticket))
      .sort((a, b) => ticketCompletionSortKey(b).localeCompare(ticketCompletionSortKey(a)));
  }
  lastOutsideHoursSheetRows = new Set();
  const statusValues = getMultiFilterValues(ticketStatusFilterPanel);
  const includeCompleted = statusFilterIncludesCompleted(ticketStatusFilterPanel);
  const sortKey = ticketSortFilter?.value || DEFAULT_TICKET_SORT;
  let displayed = sortTickets(filtered, sortKey, { includeCompleted });
  // Type sorts (sap/infra) and open-only sorts can drop family members — re-attach, then glue.
  displayed = expandFilteredTicketsWithSubtaskFamily(displayed, filtered);
  // Status multi-select wins over family re-attach (Completed unchecked ⇒ no Completed rows).
  if (statusValues.length) {
    displayed = enforceSelectedStatuses(displayed, statusValues);
  } else if (
    !includeCompleted
    && (sortKey === "milestone-open-desc" || sortKey === "important-remarks-first")
  ) {
    // Open-only sorts must stay open after family re-attach when Status is All.
    displayed = displayed.filter(isOpenTicket);
  }
  if (search) {
    autoExpandParentsForNewSearch(search, displayed, "tickets");
  } else {
    lastTicketSearchQueryForExpand = "";
  }
  return groupTicketsWithSubtasks(displayed);
}

function getFilteredDisplayedProjectTickets() {
  const search = cleanText(projectSearchFilter?.value);
  const filtered = applyProjectFilters(getProjectTickets());
  const statusValues = getMultiFilterValues(projectStatusFilterPanel);
  const includeCompleted = statusFilterIncludesCompleted(projectStatusFilterPanel);
  const sortKey = projectSortFilter?.value || DEFAULT_TICKET_SORT;
  let displayed = sortTickets(filtered, sortKey, { includeCompleted });
  // Re-attach family after sort so Daily SAP/Infra subtasks stay under their project parent.
  displayed = expandFilteredTicketsWithSubtaskFamily(displayed, filtered);
  if (statusValues.length) {
    displayed = enforceSelectedStatuses(displayed, statusValues);
  } else if (
    !includeCompleted
    && (sortKey === "milestone-open-desc" || sortKey === "important-remarks-first")
  ) {
    displayed = displayed.filter(isOpenTicket);
  }
  if (search) {
    autoExpandParentsForNewSearch(search, displayed, "projects");
  } else {
    lastProjectSearchQueryForExpand = "";
  }
  return groupTicketsWithSubtasks(displayed);
}

function downloadCsv(tickets = getFilteredDisplayedTickets(), filenameBase = "tarmal-tickets") {
  const headers = [
    "Task",
    "Priority",
    "Owner",
    "Raised By",
    "Status",
    "Type",
    "Company",
    "Start date",
    "End date",
    "Milestone",
    "Parent Sheet Row",
    "Remarks",
    "Original Owner"
  ];
  const csvRows = tickets.map((ticket) =>
    headers
      .map((header) => {
        let value = header === "Remarks" ? ticket.Remarks : ticket[header];
        if (header === "Priority") value = formatPriorityLabel(ticket.Priority);
        if (header === "Original Owner") value = isTicketOriginalOwnerBhanu(ticket) ? "Bhanu" : "";
        if (header === "Company") value = getTicketCompany(ticket);
        if (header === "Owner") value = formatTicketAssignees(ticket) || ticket.Owner;
        if (header === "Parent Sheet Row") value = ticket.parentSheetRow || "";
        return `"${String(value ?? "").replaceAll('"', '""')}"`;
      })
      .join(",")
  );
  const csv = [headers.join(","), ...csvRows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${filenameBase}-${tickets.length}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function downloadProjectsCsv() {
  downloadCsv(getFilteredDisplayedProjectTickets(), "tarmal-projects");
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (form.classList.contains("ticket-form-submitting")) return;

  const allowedOwners = new Set(getVisibleOwnerNames().map((name) => name.toLowerCase()));
  const selectedOwners = getNewTicketOwners()
    .filter(isSelectableTicketOwner)
    .filter((owner) => allowedOwners.has(cleanText(owner).toLowerCase()));
  if (!selectedOwners.length) {
    alert(getNewTicketOwners().length
      ? "You can only assign tickets to yourself and team members who report to you."
      : "Select at least one owner.");
    return;
  }

  const createTypeError = assertCreatableTicketType(form.elements?.Type?.value);
  if (createTypeError) {
    alert(createTypeError);
    syncTicketTypeSelectOptions(form.elements?.Type, {
      mode: "create",
      currentType: fallbackTypeForNonAdmin(form.elements?.Type?.value)
    });
    return;
  }

  const submissionId = createSubmissionId();
  // Re-submit of the same failed create: reuse existing pending locals with this form's
  // identity instead of pushing more clones. Match by submissionId stamped on first attempt.
  const existingPending = readTickets().filter((ticket) =>
    !Number(ticket.sheetRow)
    && ticketIdentityKey(ticket) === ticketIdentityKey({
      Task: String(new FormData(form).get("Task") || ""),
      Owner: primaryOwnerFromAssignees(selectedOwners)
    })
    && Number(ticket.pendingSheetSync) > 0
  );

  let ticketsToCreate;
  const formIntentTickets = buildTicketsFromForm(selectedOwners, { submissionId });
  if (existingPending.length && existingPending.length === formIntentTickets.length) {
    ticketsToCreate = existingPending.map((ticket) => normalizeTicket({
      ...ticket,
      submissionId: ticket.submissionId || submissionId,
      ticketId: ticketStableId(ticket) || createTicketId(),
      pendingSheetSync: Date.now(),
      pendingFields: PENDING_SYNC_FIELD_KEYS.slice()
    }));
    writeTickets(readTickets().map((ticket) => {
      const replacement = ticketsToCreate.find((entry) => ticketStableId(entry) === ticketStableId(ticket)
        || (!ticketStableId(entry) && ticketsMatchIdentity(entry, ticket) && !Number(ticket.sheetRow)));
      return replacement || ticket;
    }));
  } else {
    ticketsToCreate = formIntentTickets.map((ticket) =>
      normalizeTicket(stampTicketCompletion(applyTicketApprovalPreview({
        ...ticket,
        pendingSheetSync: Date.now(),
        pendingFields: PENDING_SYNC_FIELD_KEYS.slice()
      }), null))
    );
  }

  // Sheet payload keeps pre-approval status intent so Apps Script applies workflow authoritatively.
  const sheetCreateTickets = ticketsToCreate.map((local) => {
    const intent = formIntentTickets.find((entry) =>
      cleanText(entry.Owner).toLowerCase() === cleanText(local.Owner).toLowerCase()
    ) || local;
    const kind = getRequiredApprovalKind(intent, null);
    if (kind === "completion") {
      return stampTicketCompletion({
        ...local,
        Type: intent.Type || local.Type,
        Status: "Completed"
      }, null);
    }
    if (kind === "project-type") {
      return { ...local, Type: intent.Type || local.Type, Status: intent.Status || "Not started" };
    }
    if (isPendingApprovalStatus(local.Status) && !isPendingApprovalStatus(intent.Status)) {
      return { ...local, Type: intent.Type || local.Type, Status: intent.Status || "Not started" };
    }
    return local;
  });

  const completionError = formIntentTickets.map(getTicketCompletionError).find(Boolean)
    || ticketsToCreate.map(getTicketCompletionError).find(Boolean);
  if (completionError) {
    alert(completionError);
    return;
  }

  const focusTickets = ticketFormFocusToggle?.checked && !ticketFormFocusField?.hidden
    ? pickCreatedTicketsForMyFocus(ticketsToCreate)
    : [];

  startTicketSubmitProgress("Saving tickets locally...");
  await yieldToUi();

  if (!(existingPending.length && existingPending.length === formIntentTickets.length)) {
    const tickets = readTickets();
    ticketsToCreate.forEach((ticket) => {
      const already = tickets.some((entry) => ticketStableId(entry) === ticketStableId(ticket)
        || (cleanText(entry.submissionId) && cleanText(entry.submissionId) === cleanText(ticket.submissionId)
          && ticketsMatchIdentity(entry, ticket)));
      if (!already) tickets.push(ticket);
    });
    writeTickets(tickets);
  }
  addTicketsToMyFocus(focusTickets);
  renderTickets();
  setTicketSubmitProgress(70, "Saved locally");
  await yieldToUi();

  // Optimistic UI: acknowledge local save immediately; sheet sync runs in background.
  form.reset();
  clearTicketFormOwners();
  clearTicketNotesEditor(ticketNotesEditor, ticketNotesInput);
  form.elements["Start date"].valueAsDate = new Date();
  finishTicketSubmitProgress(true);
  closeTicketCreateModal();

  if (!SHEET_WEB_APP_URL) {
    setStatus("ok", "Saved locally (sync not configured)");
    clearDuplicateTicketInFlight();
    return;
  }

  setStatus(
    "online",
    navigator.onLine === false
      ? "Saved locally — will sync when online"
      : "Saved locally — syncing…"
  );

  void (async () => {
    try {
      await sendNewTicketsToSheet(sheetCreateTickets);
      rekeyCreatedMyFocusTickets(focusTickets);
      renderTickets({ force: true, activeOnly: true });

      const needsBackgroundScreenshots = ticketsToCreate.some((ticket) => {
        const saved = getValidTickets().find((entry) =>
          (ticketStableId(ticket) && ticketStableId(entry) === ticketStableId(ticket))
          || ticketIdentityKey(entry) === ticketIdentityKey(ticket)
        );
        return saved && ticketHasLocalScreenshotsOnly(saved);
      });

      if (needsBackgroundScreenshots) {
        setStatus("online", "Ticket submitted — screenshots uploading in background");
        queueBackgroundScreenshotSync(ticketsToCreate).catch((error) => {
          console.error(error);
          setStatus("error", "Ticket saved — screenshot upload may still be running");
        });
      } else if (ticketsToCreate.length > 1) {
        setStatus("ok", `Created ${ticketsToCreate.length} tickets`);
      } else {
        setStatus("ok", "Ticket created successfully");
      }
    } catch (error) {
      console.error(error);
      scheduleUnsyncedTicketRetry(2000);
      setStatus("error", `${friendlySheetSyncError(error)} — saved locally, will retry`);
    } finally {
      clearDuplicateTicketInFlight();
    }
  })();
});

ticketEditForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!canEditTickets()) {
    alert("You do not have permission to edit tickets.");
    return;
  }
  if (ticketEditSubmitInFlight || ticketEditDeleteInFlight || ticketEditForm.classList.contains("ticket-form-submitting")) {
    return;
  }

  const updatedTicket = ticketFromEditForm();
  const editAssignees = getTicketAssignees(updatedTicket);
  const previousAssignees = new Set(getTicketAssignees(activeEditTicket || {}).map((name) => name.toLowerCase()));
  if (!editAssignees.length || editAssignees.some((name) => !isOwnerVisibleToCurrentUser(name) && !previousAssignees.has(name.toLowerCase()))) {
    alert("You can only assign tickets to yourself and team members who report to you.");
    return;
  }

  const typeChangeError = assertEditableTicketType(updatedTicket.Type, activeEditTicket?.Type);
  if (typeChangeError) {
    alert(typeChangeError);
    syncTicketTypeSelectOptions(ticketEditForm.elements.Type, {
      mode: "edit",
      currentType: activeEditTicket?.Type || "Daily - Infra"
    });
    return;
  }

  const completionError = getTicketCompletionError(updatedTicket);
  if (completionError) {
    alert(completionError);
    return;
  }

  // Protect Completed → Not started / casual reopen (manager confirm).
  const priorStatus = cleanText(activeEditTicket?.Status);
  const nextStatus = cleanText(updatedTicket.Status);
  if (/^completed$/i.test(priorStatus) && nextStatus && !/^completed$/i.test(nextStatus) && !/^pending approval$/i.test(nextStatus)) {
    if (!canCurrentUserApproveTicket(activeEditTicket || updatedTicket)) {
      if (!confirm("This task is Completed. Reopening it will undo completion. Continue?")) {
        return;
      }
    }
  }

  // Stale Pending Approval must not overwrite a manager Completed already on the sheet.
  if (/^pending approval$/i.test(nextStatus) && /^completed$/i.test(priorStatus)) {
    alert("This task is already Completed. Refresh and reopen the editor before changing status.");
    return;
  }

  if (!updatedTicket.sheetRow) {
    updatedTicket.sheetRow = await ensureTicketSheetRow({
      ...updatedTicket,
      ...rowIdentityFields(updatedTicket, activeEditTicket),
      ticketId: ticketStableId(activeEditTicket) || ticketStableId(updatedTicket)
    });
  }
  if (!updatedTicket.sheetRow) {
    alert("Could not determine which ticket to update. Click Refresh on the Tickets tab, then try again.");
    return;
  }

  if (ticketEditSheetRow) {
    ticketEditSheetRow.value = String(updatedTicket.sheetRow);
  }

  const sheetTicket = stampTicketCompletion({
    ...updatedTicket,
    ...rowIdentityFields(updatedTicket, activeEditTicket),
    ticketId: ticketStableId(updatedTicket) || ticketStableId(activeEditTicket) || "",
    expectedStatus: priorStatus || nextStatus,
    lastKnownStatus: priorStatus || nextStatus,
    lastUpdated: cleanText(activeEditTicket?.lastUpdated) || cleanText(updatedTicket.lastUpdated) || new Date().toISOString()
  }, activeEditTicket);
  const localTicket = stampTicketCompletion(applyTicketApprovalPreview({
    ...sheetTicket,
    lastUpdated: new Date().toISOString()
  }, activeEditTicket), activeEditTicket);

  ticketEditSubmitInFlight = true;
  ticketEditForm.classList.add("ticket-form-submitting");
  setTicketEditBusyState({ saving: true });
  setStatus("", "Saving ticket locally...");

  try {
    updateLocalTicket(localTicket, { allowCreate: false });
    if (resolveTicketRecurrenceValue(localTicket)) {
      clearLocalSeriesRecurrenceExcept(localTicket);
    }
    queueChildCompanyCascadeSync(cascadeParentCompanyToChildrenLocally(localTicket));
  } catch (localError) {
    ticketEditSubmitInFlight = false;
    ticketEditForm.classList.remove("ticket-form-submitting");
    setTicketEditBusyState();
    resetTicketEditSaveUi();
    const message = friendlySheetSyncError(localError);
    setStatus("error", message);
    alert(`${message}\n\nThe editor will stay open so you can retry.`);
    return;
  }

  // Optimistic UI: localStorage is source of truth for the click; sheet sync is background.
  ticketEditSubmitInFlight = false;
  ticketEditForm.classList.remove("ticket-form-submitting");
  setTicketEditBusyState();
  resetTicketEditSaveUi();
  // Saved — do not restore pre-edit dates on close.
  clearTicketEditDirtyState();
  activeEditOriginalDates = null;
  closeTicketEditor();
  renderTickets({ force: true, activeOnly: true });
  lastPresentationBoardSignature = "";
  renderPresentationView();
  setStatus(
    "online",
    !SHEET_WEB_APP_URL
      ? "Saved locally (sync not configured)"
      : (navigator.onLine === false
        ? "Saved locally — will sync when online"
        : "Saved locally — syncing…")
  );

  if (!SHEET_WEB_APP_URL) return;

  const hasPendingAttachments = extractNoteAttachments(updatedTicket.NotesHtml || "").length > 0;
  if (!hasPendingAttachments && !resolveTicketChangedFields(sheetTicket).length) {
    // Nothing changed: a full-row write here would only push stale local values.
    try {
      updateLocalTicket(sheetTicket, { allowCreate: false, clearPendingSync: true });
    } catch (error) {
      console.warn("Could not clear no-op edit pending", error);
    }
    setStatus("online", "No changes to save");
    return;
  }
  queueBackgroundTicketSheetUpdate(sheetTicket, {
    hasPendingAttachments,
    sheetRow: Number(updatedTicket.sheetRow) || Number(sheetTicket.sheetRow) || 0
  }).catch((error) => console.error(error));
});

closeTicketEditButton?.addEventListener("click", closeTicketEditor);
cancelTicketEditButton?.addEventListener("click", closeTicketEditor);
deleteTicketEditButton?.addEventListener("click", requestTicketDelete);
printMomEditButton?.addEventListener("click", printMomFromEdit);
emailMomEditButton?.addEventListener("click", emailMomFromEdit);
ticketEditForm?.elements?.Type?.addEventListener("change", syncMomEditActionsVisibility);
confirmMomPrintOptionsButton?.addEventListener("click", executeMomPrintFromOptions);
cancelMomPrintOptionsButton?.addEventListener("click", closeMomPrintOptionsModal);
closeMomPrintOptionsButton?.addEventListener("click", closeMomPrintOptionsModal);
confirmDeleteTicketButton?.addEventListener("click", executeTicketDelete);
cancelDeleteTicketButton?.addEventListener("click", closeTicketDeleteConfirm);
closeTicketDeleteConfirmButton?.addEventListener("click", closeTicketDeleteConfirm);

momPrintOptionsModal?.addEventListener("click", (event) => {
  if (event.target === momPrintOptionsModal) {
    closeMomPrintOptionsModal();
  }
});

ticketDeleteConfirmModal?.addEventListener("click", (event) => {
  if (event.target === ticketDeleteConfirmModal && !ticketEditDeleteInFlight) {
    closeTicketDeleteConfirm();
  }
});

ticketEditModal?.addEventListener("click", (event) => {
  if (event.target === ticketEditModal) {
    closeTicketEditor();
  }
});

initOverflowMenus();

// Capture on window first so Chrome does not open a new tab / Save dialog on portal hotkeys.
window.addEventListener("keydown", onPortalTicketHotkeyCapture, true);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && momPrintOptionsModal && !momPrintOptionsModal.hidden) {
    closeMomPrintOptionsModal();
    return;
  }
  if (event.key === "Escape" && ticketDeleteConfirmModal && !ticketDeleteConfirmModal.hidden) {
    closeTicketDeleteConfirm();
    return;
  }
  if (event.key === "Escape" && screenshotPreviewModal && !screenshotPreviewModal.hidden) {
    closeScreenshotPreview();
    return;
  }
  if (event.key === "Escape" && userCreateModal && !userCreateModal.hidden) {
    closeUserCreateModal();
    return;
  }
  if (event.key === "Escape" && ticketCreateModal && !ticketCreateModal.hidden) {
    closeTicketCreateModal();
    return;
  }
  if (event.key === "Escape" && ticketEditModal && !ticketEditModal.hidden) {
    closeTicketEditor();
    return;
  }
  if (event.key === "Escape" && isRemarksPopoverOpen()) {
    event.preventDefault();
    closeRemarksPopover({ restoreFocus: true });
    return;
  }

  if (!screenshotPreviewModal?.hidden) {
    if (event.key === "ArrowLeft") {
      screenshotPreviewPrev?.click();
    }
    if (event.key === "ArrowRight") {
      screenshotPreviewNext?.click();
    }
  }
});

document.addEventListener("click", (event) => {
  const trigger = event.target.closest?.(".remarks-line-trigger");
  if (trigger) {
    event.preventDefault();
    event.stopPropagation();
    toggleRemarksPopover(trigger);
    return;
  }
  if (!isRemarksPopoverOpen()) return;
  if (remarksPopoverEl?.contains(event.target)) return;
  closeRemarksPopover();
}, true);

document.addEventListener("scroll", syncRemarksPopoverPosition, true);
window.addEventListener("resize", syncRemarksPopoverPosition);

closeScreenshotPreviewButton?.addEventListener("click", closeScreenshotPreview);
screenshotPreviewPrev?.addEventListener("click", () => {
  if (screenshotPreviewState.index > 0) {
    screenshotPreviewState.index -= 1;
    updateScreenshotPreviewView();
  }
});
screenshotPreviewNext?.addEventListener("click", () => {
  if (screenshotPreviewState.index < screenshotPreviewState.urls.length - 1) {
    screenshotPreviewState.index += 1;
    updateScreenshotPreviewView();
  }
});
screenshotPreviewModal?.addEventListener("click", (event) => {
  if (event.target === screenshotPreviewModal) {
    closeScreenshotPreview();
  }
});

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActiveTab(button.dataset.tab);
    if (button.dataset.tab === "users") refreshUsersFromSheet();
    if (button.dataset.tab === "asset-list") {
      Auth.refreshSessionRights();
      if (typeof refreshAssetsFromSheet === "function") {
        refreshAssetsFromSheet();
      }
    }
    if (button.dataset.tab === "consumables") {
      Auth.refreshSessionRights();
      if (typeof refreshConsumablesFromSheet === "function") {
        refreshConsumablesFromSheet();
      }
    }
    if (button.dataset.tab === "asset-register") {
      Auth.refreshSessionRights();
    }
    if (button.dataset.tab === "documents") {
      Auth.refreshSessionRights();
      if (typeof refreshDocumentsFromSheet === "function") {
        refreshDocumentsFromSheet();
      }
    }
    if (button.dataset.tab === "procurement") {
      if (typeof refreshProcurementFromSheet === "function") {
        refreshProcurementFromSheet();
      }
    }
  });
});

enterPresentModeButton?.addEventListener("click", () => setPresentMode(true));
exitPresentModeButton?.addEventListener("click", () => setPresentMode(false));
document.addEventListener("fullscreenchange", onPresentModeFullscreenChange);
document.addEventListener("webkitfullscreenchange", onPresentModeFullscreenChange);
document.addEventListener("MSFullscreenChange", onPresentModeFullscreenChange);
presentationOwnerFilter?.addEventListener("change", () => {
  selectedPresentationOwner = cleanText(presentationOwnerFilter.value) || "all";
  schedulePresentationViewRender();
});
presentationPriorityFilter?.addEventListener("change", () => {
  selectedPresentationPriority = normalizePresentationPriorityFilter(presentationPriorityFilter.value);
  if (presentationPriorityFilter) presentationPriorityFilter.value = selectedPresentationPriority;
  schedulePresentationViewRender();
});
presentationSearchFilter?.addEventListener("input", () => {
  schedulePresentationViewRender(120);
});
presentationSearchFilter?.addEventListener("search", () => {
  // Native clear (X) on type=search fires "search"; re-render immediately.
  schedulePresentationViewRender(0);
});
presentationPeriodFilters?.querySelectorAll("[data-period]").forEach((button) => {
  button.addEventListener("click", () => {
    selectedPresentationPeriod = button.dataset.period || "all";
    presentationPeriodFilters.querySelectorAll("[data-period]").forEach((chip) => {
      chip.classList.toggle("is-active", chip === button);
    });
    syncPresentationCustomRangeVisibility();
    syncSelectFilterPillStates();
    schedulePresentationViewRender();
  });
});
presentationDateFrom?.addEventListener("change", () => {
  if (selectedPresentationPeriod === "custom") schedulePresentationViewRender();
});
presentationDateTo?.addEventListener("change", () => {
  if (selectedPresentationPeriod === "custom") schedulePresentationViewRender();
});
syncPresentationCustomRangeVisibility();
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.classList.contains("present-mode")) {
    setPresentMode(false);
  }
});

document.querySelectorAll("[data-goto-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    const tab = button.dataset.gotoTab;
    if (tab) setActiveTab(tab);
  });
});

document.querySelectorAll("[data-open-ticket-create]").forEach((button) => {
  button.addEventListener("click", () => openTicketCreateModal());
});

openTicketCreateButton?.addEventListener("click", openTicketCreateModal);
closeTicketCreateButton?.addEventListener("click", closeTicketCreateModal);
cancelTicketCreateButton?.addEventListener("click", closeTicketCreateModal);
clearTicketCreateParentButton?.addEventListener("click", resetTicketCreateParent);
addSubtaskFromEditButton?.addEventListener("click", () => {
  const sheetRow = Number(activeEditTicket?.sheetRow || ticketEditSheetRow?.value);
  if (!sheetRow) return;
  closeTicketEditor();
  openSubtaskCreateModal(sheetRow);
});
ticketEditParentLink?.addEventListener("click", () => {
  const sheetRow = Number(ticketEditParentLink.dataset.sheetRow);
  if (!sheetRow) return;
  openTicketEditor(sheetRow);
});

ticketCreateModal?.addEventListener("click", (event) => {
  if (event.target === ticketCreateModal) {
    closeTicketCreateModal();
  }
});

async function confirmManualSheetRefresh() {
  if (!hasRecentPendingTicketSync()) return true;
  return confirm(
    "You have recent local edits still syncing. Refresh will pull the latest sheet data for other tickets; fields you edited here stay protected until the save finishes.\n\nUse Clear Local on both machines if you need a full reset.\n\nContinue with Refresh?"
  );
}

async function handleManualSheetRefresh() {
  if (!(await confirmManualSheetRefresh())) return false;
  return refreshFromSheet();
}

refreshUsersButton?.addEventListener("click", refreshUsersFromSheet);

refreshSheetButton?.addEventListener("click", () => { handleManualSheetRefresh(); });
refreshProjectsSheetButton?.addEventListener("click", () => { handleManualSheetRefresh(); });
kanbanRefreshButton?.addEventListener("click", () => { handleManualSheetRefresh(); });
exportButton?.addEventListener("click", () => downloadCsv());
exportProjectsButton?.addEventListener("click", downloadProjectsCsv);
exportPerformanceButton?.addEventListener("click", downloadPerformanceCsv);
openProjectTicketCreateButton?.addEventListener("click", () => openTicketCreateModal());

[kanbanSearchFilter, kanbanOwnerFilter, kanbanPriorityFilter, kanbanShowCompleted]
.filter(Boolean)
.forEach((control) => control.addEventListener("input", () => scheduleRenderTickets()));

performanceOwnerFilter?.addEventListener("change", () => scheduleRenderTickets({ immediate: true }));
performanceTypeFilter?.addEventListener("change", () => scheduleRenderTickets({ immediate: true }));

performancePeriodFilters?.querySelectorAll("[data-period]").forEach((button) => {
  button.addEventListener("click", () => {
    setSelectedPerformancePeriod(button.dataset.period || "today");
    scheduleRenderTickets({ immediate: true });
  });
});
setSelectedPerformancePeriod(selectedPerformancePeriod);

ticketSearchFilter?.addEventListener("input", () => scheduleRenderTickets());
ticketSortFilter?.addEventListener("change", () => {
  scheduleRenderTickets({ immediate: true });
  // Outside-hours / completed-date sorts need TaskAudit closedOn — force a full (non-lite) refresh.
  if ((isTicketOutsideHoursFilterOn() || isTicketCompletedDateFilterOn()) && SHEET_WEB_APP_URL) {
    refreshFromSheet({ skipScreenshotSync: true, silent: true, lite: false, retries: 1 }).catch(() => {});
  }
});
projectSearchFilter?.addEventListener("input", () => scheduleRenderTickets());
projectSortFilter?.addEventListener("change", () => scheduleRenderTickets({ immediate: true }));

initMultiFilterControls();
populatePresentationTypeFilter();
bindRecurrenceFormControls("ticketForm");
bindRecurrenceFormControls("ticketEdit");
setTicketSortFilter(DEFAULT_TICKET_SORT);
setProjectSortFilter(DEFAULT_TICKET_SORT);
bindClearTicketFiltersButtons();
initTicketFilterChrome();

function bindClearTicketFiltersButtons() {
  clearTicketFilters?.addEventListener("click", () => {
    resetTicketFilters();
    setMyFocusMode(false, { render: false });
    scheduleRenderTickets({ immediate: true });
  });
  clearProjectFilters?.addEventListener("click", () => {
    resetProjectFilters();
    scheduleRenderTickets({ immediate: true });
  });

  document.querySelector("#clearKanbanFilters")?.addEventListener("click", () => {
    if (kanbanSearchFilter) kanbanSearchFilter.value = "";
    if (kanbanOwnerFilter) kanbanOwnerFilter.value = "";
    if (kanbanPriorityFilter) kanbanPriorityFilter.value = "";
    if (kanbanShowCompleted) kanbanShowCompleted.checked = false;
    syncSelectFilterPillStates();
    scheduleRenderTickets({ immediate: true });
  });

  document.querySelector("#clearPresentationFilters")?.addEventListener("click", () => {
    if (presentationSearchFilter) presentationSearchFilter.value = "";
    if (presentationOwnerFilter) presentationOwnerFilter.value = "all";
    if (presentationPriorityFilter) presentationPriorityFilter.value = "all";
    selectedPresentationOwner = "all";
    selectedPresentationPriority = "all";
    selectedPresentationPeriod = "all";
    if (presentationTypeFilterPanel) {
      setMultiFilterValues(presentationTypeFilterPanel, DEFAULT_PRESENTATION_TYPES);
      updatePresentationTypeFilterLabel();
    }
    selectedPresentationTypes = DEFAULT_PRESENTATION_TYPES.slice();
    persistPresentationTypes(selectedPresentationTypes);
    presentationPeriodFilters?.querySelectorAll("[data-period]").forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.period === "all");
    });
    const customRange = document.querySelector("#presentationCustomRange");
    if (customRange) customRange.hidden = true;
    if (presentationDateFrom) presentationDateFrom.value = "";
    if (presentationDateTo) presentationDateTo.value = "";
    syncPresentationCustomRangeVisibility();
    syncSelectFilterPillStates();
    if (typeof schedulePresentationViewRender === "function") schedulePresentationViewRender();
  });

  document.querySelector("#clearPerformanceFilters")?.addEventListener("click", () => {
    if (performanceOwnerFilter) performanceOwnerFilter.value = "";
    if (performanceTypeFilter) performanceTypeFilter.value = "";
    if (typeof setSelectedPerformancePeriod === "function") setSelectedPerformancePeriod("today");
    else selectedPerformancePeriod = "today";
    syncSelectFilterPillStates();
    if (typeof renderPerformance === "function") {
      try { renderPerformance(typeof getValidTickets === "function" ? getValidTickets() : []); } catch { /* ignore */ }
    }
  });

  document.addEventListener("change", (event) => {
    const select = event.target?.closest?.(".ticket-filters--modern select, .performance-filter-pills select, .filters-mega select");
    if (select) {
      syncSelectFilterPillStates(select.closest(".ticket-filters--modern, .performance-filter-pills, .filters-mega") || document);
      return;
    }
    const megaControl = event.target?.closest?.(".filters-mega input[type='date'], .filters-mega input[type='checkbox']");
    if (megaControl) syncSelectFilterPillStates(megaControl.closest(".filters-mega") || document);
  });
  document.addEventListener("input", (event) => {
    const search = event.target?.closest?.(".ticket-filters--modern .filter-search-modern input");
    if (search) syncSelectFilterPillStates(search.closest(".ticket-filters--modern") || document);
  });
  document.addEventListener("click", (event) => {
    if (!event.target?.closest?.("#clearAssetFilters, #clearConsumableFilters, #clearDocumentFilters, #clearProcurementFilters")) return;
    window.requestAnimationFrame(() => syncSelectFilterPillStates());
  });
}

async function forceAlignTicketsFromSheet() {
  writeDeletedTicketTombstones([]);
  invalidateTicketsMemoryCache();
  try {
    localStorage.removeItem(LOCAL_KEY);
    localStorage.removeItem(LOCAL_BACKUP_KEY);
  } catch (error) {
    console.warn("Could not clear local ticket cache.", error);
  }
  ticketsMemoryCache = null;

  if (!SHEET_WEB_APP_URL) {
    writeTickets([]);
    renderTickets();
    setStatus("", "Sync not configured");
    return false;
  }

  setStatus("", "Pulling tickets from Google Sheet...");
  const ok = await refreshFromSheet({ forceRender: true, immediateRender: true });
  if (ok) {
    setStatus("online", `Aligned ${getValidTickets().length} tickets from sheet`);
  }
  return ok;
}

clearLocalButton?.addEventListener("click", async () => {
  const message = SHEET_WEB_APP_URL
    ? "Discard this device's local ticket cache and reload everything from the Google Sheet?\n\nUse this on both machines if they show different data. Synced sheet rows are not deleted."
    : "Clear locally saved ticket previews? This does not delete synced tickets.";
  if (!confirm(message)) return;
  await forceAlignTicketsFromSheet();
});

userForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(userForm);
  const name = cleanText(data.get("name"));
  const username = cleanText(data.get("username")) || name;
  const email = cleanText(data.get("email"));
  const password = cleanText(data.get("password"));
  const manager = cleanText(data.get("manager"));
  const rights = rightsFromForm(userForm);

  if (!Object.values(rights).some(Boolean)) {
    alert("Select at least one right for the user.");
    return;
  }

  if (manager && managerAssignmentWouldCycle(name, manager)) {
    alert("That manager would create a reporting cycle.");
    return;
  }

  if (password.length < 6) {
    alert("Password must be at least 6 characters.");
    return;
  }

  const users = readUsers();
  if (users.some((user) => user.name.toLowerCase() === name.toLowerCase())) {
    alert("A user with this name already exists.");
    return;
  }

  users.push({
    id: createUserId(),
    name,
    username,
    email,
    password,
    active: true,
    rights,
    pendingSheetSync: Date.now()
  });
  await writeUsers(users);
  try {
    await savePortalUserManager({ name, username, email }, manager);
  } catch (error) {
    renderUsers();
    userForm.reset();
    rolePreset.value = "custom";
    renderRightsForm(emptyRights());
    populateUserFormManagerSelect();
    closeUserCreateModal();
    alert(`User "${name}" created, but the manager could not be saved.\n${error?.message || error}\nRedeploy Apps Script if UserMaster writes were recently added.`);
    console.error(error);
    return;
  }
  renderUsers();
  userForm.reset();
  rolePreset.value = "custom";
  renderRightsForm(emptyRights());
  populateUserFormManagerSelect();
  closeUserCreateModal();
  alert(`User "${name}" created and synced.\nLogin: ${username}\nPassword: ${password}`);
});

generatePasswordButton?.addEventListener("click", () => {
  userPasswordInput.value = Auth.generatePassword();
});

copyPasswordButton?.addEventListener("click", async () => {
  if (!userPasswordInput.value) {
    userPasswordInput.value = Auth.generatePassword();
  }
  try {
    await navigator.clipboard.writeText(userPasswordInput.value);
    copyPasswordButton.textContent = "Copied";
    setTimeout(() => {
      copyPasswordButton.textContent = "Copy Password";
    }, 1200);
  } catch {
    alert("Could not copy password.");
  }
});

logoutButton?.addEventListener("click", () => Auth.logout());

function resetUserCreateForm() {
  if (!userForm) return;
  userForm.reset();
  if (rolePreset) rolePreset.value = "custom";
  renderRightsForm(emptyRights());
  populateUserFormManagerSelect();
}

function openUserCreateModal() {
  if (!userCreateModal) return;
  resetUserCreateForm();
  userCreateModal.hidden = false;
  document.body.classList.add("modal-open");
  userForm?.elements?.name?.focus();
}

function closeUserCreateModal() {
  if (!userCreateModal || userCreateModal.hidden) return;
  userCreateModal.hidden = true;
  resetUserCreateForm();
  if (
    (!ticketCreateModal || ticketCreateModal.hidden)
    && (!ticketEditModal || ticketEditModal.hidden)
    && (!screenshotPreviewModal || screenshotPreviewModal.hidden)
  ) {
    document.body.classList.remove("modal-open");
  }
}

openUserCreateButton?.addEventListener("click", openUserCreateModal);
closeUserCreateButton?.addEventListener("click", closeUserCreateModal);
cancelUserCreateButton?.addEventListener("click", closeUserCreateModal);
userCreateModal?.addEventListener("click", (event) => {
  if (event.target === userCreateModal) closeUserCreateModal();
});

userForm?.addEventListener("reset", () => {
  rolePreset.value = "custom";
  renderRightsForm(emptyRights());
  window.requestAnimationFrame(() => populateUserFormManagerSelect());
});

userForm?.elements?.name?.addEventListener("input", () => {
  const selected = cleanText(userFormManager?.value);
  populateUserFormManagerSelect(selected);
});

rolePreset?.addEventListener("change", () => applyRolePreset(rolePreset.value));

deleteSelectedUsersButton?.addEventListener("click", async () => {
  const selectedIds = [...userRows.querySelectorAll("tr")]
    .filter((row) => row.querySelector(".user-select")?.checked)
    .map((row) => row.dataset.userId);

  if (!selectedIds.length) return;
  if (!confirm(`Delete ${selectedIds.length} selected user(s)?`)) return;

  const allUsers = readUsers();
  const deleting = allUsers.filter((user) => selectedIds.includes(user.id) && !Auth.isBuiltInAdmin(user));
  if (!deleting.length) {
    alert("The built-in admin user cannot be deleted.");
    return;
  }
  Auth.markDeletedUsers(deleting);
  const remaining = allUsers.filter((user) => !deleting.some((entry) => entry.id === user.id));
  await writeUsers(remaining);
  renderUsers();
});

form?.addEventListener("reset", () => {
  clearTicketNotesEditor(ticketNotesEditor, ticketNotesInput);
  clearTicketFormOwners();
  resetSurajTicketCreateTracking();
});

form?.elements.Type?.addEventListener("change", () => {
  ticketCreateTypeTouched = true;
});
form?.elements.Milestone?.addEventListener("change", () => {
  ticketCreateMilestoneTouched = true;
});
form?.elements.Milestone?.addEventListener("input", () => {
  ticketCreateMilestoneTouched = true;
});
function bindTicketCompanyAutofill(formElement, formKind, notesEditor) {
  if (!formElement || formElement.dataset.companyBound === "1") return;
  formElement.dataset.companyBound = "1";
  const refresh = () => syncTicketCompanyFromForm(formKind);
  formElement.elements?.Task?.addEventListener("input", refresh);
  formElement.elements?.Task?.addEventListener("change", refresh);
  formElement.elements?.["Raised By"]?.addEventListener("input", refresh);
  formElement.elements?.Type?.addEventListener("change", refresh);
  notesEditor?.addEventListener("input", refresh);
  formElement.elements?.Company?.addEventListener("change", () => markTicketCompanyManual(formKind));
  formElement.addEventListener("reset", () => {
    window.setTimeout(() => {
      if (formKind === "edit") ticketEditCompanyTouched = false;
      else ticketCreateCompanyTouched = false;
      setTicketCompanyLocked(formElement, false);
      syncTicketCompanyFromForm(formKind);
    }, 0);
  });
  syncTicketCompanyFromForm(formKind);
}

bindTicketCompanyAutofill(form, "create", ticketNotesEditor);
bindTicketCompanyAutofill(ticketEditForm, "edit", ticketEditNotesEditor);
form?.elements?.Task?.addEventListener("input", () => maybeAutofillRaisedByFromTask("create"));
form?.elements?.Task?.addEventListener("change", () => maybeAutofillRaisedByFromTask("create"));
form?.elements?.["Raised By"]?.addEventListener("input", () => onRaisedByFieldManualInput("create"));
form?.elements?.["Raised By"]?.addEventListener("change", () => onRaisedByFieldManualInput("create"));
ticketEditForm?.elements?.Task?.addEventListener("input", () => maybeAutofillRaisedByFromTask("edit"));
ticketEditForm?.elements?.Task?.addEventListener("change", () => maybeAutofillRaisedByFromTask("edit"));
ticketEditForm?.elements?.["Raised By"]?.addEventListener("input", () => onRaisedByFieldManualInput("edit"));
ticketEditForm?.elements?.["Raised By"]?.addEventListener("change", () => onRaisedByFieldManualInput("edit"));
form?.elements?.Status?.addEventListener("change", onTicketStatusChangeForEndDate);
ticketEditForm?.elements?.Status?.addEventListener("change", onTicketStatusChangeForEndDate);
document.querySelector("#ticketFormOutsideHoursToggle")?.addEventListener("change", onOutsideHoursToggleChange);
document.querySelector("#ticketEditOutsideHoursToggle")?.addEventListener("change", onOutsideHoursToggleChange);

if (form?.elements["Start date"]) {
form.elements["Start date"].valueAsDate = new Date();
}
bindTicketFormDateTodayButtons(document);
bindTicketEditDateDirtyTracking();
initTicketNotesEditor(ticketNotesEditor, ticketNotesInput);
initTicketNotesEditor(ticketEditNotesEditor, ticketEditNotesInput);
initTicketFormOwnerSelect();
hideTicketSubmitProgress();
initTicketsCrossTabSync();
initChromeCollapse();
initTopbarCollapse();
initPerformanceFilterSidebar();
initToolbarCollapse();
initPresentationHeroCollapse();
initMyFocus();
const initialTab = document.querySelector(".tab-button.active")?.dataset.tab;
if (initialTab) {
  setActiveTab(initialTab, { skipRender: true });
}
Auth.refreshSessionRights();
Auth.applyAccessControl();
syncTicketTypeSelectOptions(form?.elements?.Type, {
  mode: "create",
  currentType: form?.elements?.Type?.value || "Daily - Infra"
});
syncTicketTypeSelectOptions(ticketEditForm?.elements?.Type, {
  mode: "edit",
  currentType: ticketEditForm?.elements?.Type?.value || "Daily - Infra"
});
setStatus(SHEET_WEB_APP_URL ? "online" : "", SHEET_WEB_APP_URL ? "Ready to sync" : "Sync not configured");
renderRightsForm(emptyRights());
renderUsers();
// Paint cached local tickets for the active tab only, then soft-refresh in background.
renderTickets({ deferSecondary: true, activeOnly: true, deferRecent: true });
initAutoRefresh();
if (SHEET_WEB_APP_URL) {
  softRefreshAfterLocalPaint();
}
