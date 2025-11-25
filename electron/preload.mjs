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
  runScript: ({ projectPath, script }) =>
    ipcRenderer.invoke("clarity:run-script", { projectPath, script }),

  // Tray updates
  updateProjects: (projects) =>
    ipcRenderer.send("clarity:update-projects", projects),

  // Auto-launch
  autoLaunch: {
    getStatus: () => ipcRenderer.invoke("clarity:get-auto-launch"),
    setStatus: (enabled) =>
      ipcRenderer.invoke("clarity:set-auto-launch", Boolean(enabled)),
  },

  // Export/Import
  exportProjects: () => ipcRenderer.invoke("clarity:export-projects"),
  importProjects: () => ipcRenderer.invoke("clarity:import-projects"),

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
});
