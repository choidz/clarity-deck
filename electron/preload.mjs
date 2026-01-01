import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("clarityDeck", {
  platform: process.platform,
  version: process.versions.electron,

  // Folder selection
  selectFolder: () => ipcRenderer.invoke("clarity:select-folder"),

  // Project CRUD operations
  getProjects: () => ipcRenderer.invoke("clarity:get-projects"),
  createProject: (project) => ipcRenderer.invoke("clarity:create-project", project),
  updateProject: ({ id, updates }) => ipcRenderer.invoke("clarity:update-project", { id, updates }),
  deleteProject: (id) => ipcRenderer.invoke("clarity:delete-project", id),
  updateProjectsOrder: (orders) => ipcRenderer.invoke("clarity:update-projects-order", orders),

  // IDE operations
  openIDE: ({ ide, projectPath }) =>
    ipcRenderer.invoke("clarity:open-ide", { ide, projectPath }),

  // Project scanning
  scanProject: (projectPath) =>
    ipcRenderer.invoke("clarity:scan-project", projectPath),
  updateProjectStatus: ({ projectId, status }) =>
    ipcRenderer.invoke("clarity:update-project-status", { projectId, status }),

  // Terminal and scripts
  openTerminal: (projectPath) =>
    ipcRenderer.invoke("clarity:open-terminal", projectPath),
  runScript: ({ projectPath, script, hideTerminal, scriptName, projectName }) =>
    ipcRenderer.invoke("clarity:run-script", { projectPath, script, hideTerminal, scriptName, projectName }),

  // Tray updates
  updateProjects: (projects, trayClickAction, hideTerminal) =>
    ipcRenderer.send("clarity:update-projects", { projects, trayClickAction, hideTerminal }),

  // Auto-launch
  autoLaunch: {
    getStatus: () => ipcRenderer.invoke("clarity:get-auto-launch"),
    setStatus: (enabled) =>
      ipcRenderer.invoke("clarity:set-auto-launch", Boolean(enabled)),
  },

  // System locale
  getLocale: () => ipcRenderer.invoke("clarity:get-locale"),
  setTrayLanguage: (language) => ipcRenderer.invoke("clarity:set-tray-language", language),

  // Export/Import
  exportProjects: () => ipcRenderer.invoke("clarity:export-projects"),
  importProjects: () => ipcRenderer.invoke("clarity:import-projects"),

  // Folder scanning for project auto-detection
  scanFolder: ({ folderPath, maxDepth }) =>
    ipcRenderer.invoke("clarity:scan-folder", { folderPath, maxDepth }),
  batchCreateProjects: (projects) =>
    ipcRenderer.invoke("clarity:batch-create-projects", projects),

  // Detect project info from a single path
  detectProject: (projectPath) =>
    ipcRenderer.invoke("clarity:detect-project", projectPath),

  // Settings
  settings: {
    getAll: () => ipcRenderer.invoke("clarity:get-settings"),
    get: ({ key, defaultValue }) => ipcRenderer.invoke("clarity:get-setting", { key, defaultValue }),
    set: ({ key, value }) => ipcRenderer.invoke("clarity:set-setting", { key, value }),
  },

  // Global hotkey
  hotkey: {
    get: () => ipcRenderer.invoke("clarity:get-hotkey"),
    set: (hotkey) => ipcRenderer.invoke("clarity:set-hotkey", hotkey),
  },

  // Auto-updater
  updates: {
    check: () => ipcRenderer.invoke("clarity:check-updates"),
    download: () => ipcRenderer.invoke("clarity:download-update"),
    install: () => ipcRenderer.invoke("clarity:install-update"),
    onAvailable: (callback) => ipcRenderer.on("update-available", (_event, info) => callback(info)),
    onDownloaded: (callback) => ipcRenderer.on("update-downloaded", (_event, info) => callback(info)),
    onProgress: (callback) => ipcRenderer.on("update-progress", (_event, progress) => callback(progress)),
  },

  // Error logging
  logError: ({ message, stack }) =>
    ipcRenderer.invoke("clarity:log-error", { message, stack }),

  // Project Groups
  groups: {
    getAll: () => ipcRenderer.invoke("clarity:get-groups"),
    create: (group) => ipcRenderer.invoke("clarity:create-group", group),
    update: ({ id, updates }) => ipcRenderer.invoke("clarity:update-group", { id, updates }),
    delete: (id) => ipcRenderer.invoke("clarity:delete-group", id),
  },

  // Git operations
  git: {
    getStatus: (projectPath) => ipcRenderer.invoke("clarity:git-status", projectPath),
    stage: ({ projectPath, files }) => ipcRenderer.invoke("clarity:git-stage", { projectPath, files }),
    unstage: ({ projectPath, files }) => ipcRenderer.invoke("clarity:git-unstage", { projectPath, files }),
    commit: ({ projectPath, message }) => ipcRenderer.invoke("clarity:git-commit", { projectPath, message }),
    push: ({ projectPath, remote, branch }) => ipcRenderer.invoke("clarity:git-push", { projectPath, remote, branch }),
    pull: ({ projectPath, remote, branch }) => ipcRenderer.invoke("clarity:git-pull", { projectPath, remote, branch }),
    fetch: ({ projectPath, remote, prune }) => ipcRenderer.invoke("clarity:git-fetch", { projectPath, remote, prune }),
    getBranches: (projectPath) => ipcRenderer.invoke("clarity:git-branches", projectPath),
    checkout: ({ projectPath, branch }) => ipcRenderer.invoke("clarity:git-checkout", { projectPath, branch }),
    getDiff: ({ projectPath, file, staged }) => ipcRenderer.invoke("clarity:git-diff", { projectPath, file, staged }),
    discard: ({ projectPath, files }) => ipcRenderer.invoke("clarity:git-discard", { projectPath, files }),
    getLog: ({ projectPath, maxCount }) => ipcRenderer.invoke("clarity:git-log", { projectPath, maxCount }),
  },
});
