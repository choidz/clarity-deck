import type { Project, ProjectStatus } from "@/types/project";

export {};

declare global {
  interface Window {
    clarityDeck?: {
      platform: NodeJS.Platform;
      version: string;

      // Folder selection
      selectFolder: () => Promise<string | null>;

      // Project CRUD operations
      getProjects: () => Promise<{
        success: boolean;
        projects?: Project[];
        error?: string;
      }>;
      createProject: (project: Partial<Project>) => Promise<{
        success: boolean;
        id?: string;
        error?: string;
      }>;
      updateProject: (payload: {
        id: string;
        updates: Partial<Project>;
      }) => Promise<{
        success: boolean;
        changes?: number;
        error?: string;
      }>;
      deleteProject: (id: string) => Promise<{
        success: boolean;
        changes?: number;
        error?: string;
      }>;
      updateProjectsOrder: (orders: { id: string; sortOrder: number }[]) => Promise<{
        success: boolean;
        updated?: number;
        error?: string;
      }>;

      // IDE operations
      openIDE: (payload: {
        ide: string;
        projectPath: string;
      }) => Promise<{
        success: boolean;
        error?: string;
        tried?: { cmd: string; args?: string[]; ok?: boolean; error?: string }[];
      }>;

      // Project scanning
      scanProject: (projectPath: string) => Promise<{
        success: boolean;
        status?: ProjectStatus;
        error?: string;
      }>;
      updateProjectStatus: (payload: {
        projectId: string;
        status: ProjectStatus;
      }) => Promise<{
        success: boolean;
        error?: string;
      }>;

      // Terminal and scripts
      openTerminal: (projectPath: string) => Promise<{
        success: boolean;
        error?: string;
      }>;
      runScript: (payload: {
        projectPath: string;
        script: string;
        hideTerminal?: boolean;
        scriptName?: string;
        projectName?: string;
      }) => Promise<{
        success: boolean;
        error?: string;
      }>;

      // Tray updates
      updateProjects: (
        projects: {
          id: string;
          name: string;
          path: string;
          preferredIde?: string;
          scripts?: { id: string; name: string; command: string; favorite?: boolean }[];
        }[],
        trayClickAction?: "ide" | "terminal" | "script",
        hideTerminal?: boolean
      ) => void;

      // Auto-launch
      autoLaunch: {
        getStatus: () => Promise<{
          supported: boolean;
          enabled: boolean;
          error?: string;
        }>;
        setStatus: (enabled: boolean) => Promise<{
          supported: boolean;
          enabled: boolean;
          error?: string;
        }>;
      };

      // System locale
      getLocale: () => Promise<string>;
      setTrayLanguage: (language: string) => Promise<{ success: boolean }>;

      // Export/Import
      exportProjects: () => Promise<{
        success: boolean;
        path?: string;
        canceled?: boolean;
        error?: string;
      }>;
      importProjects: () => Promise<{
        success: boolean;
        count?: number;
        canceled?: boolean;
        error?: string;
      }>;

      // Auto-updater
      updates: {
        check: () => Promise<{
          success: boolean;
          updateInfo?: any;
          error?: string;
        }>;
        download: () => Promise<{
          success: boolean;
          error?: string;
        }>;
        install: () => Promise<{
          success: boolean;
        }>;
        onAvailable: (callback: (info: { version: string; releaseDate: string }) => void) => void;
        onDownloaded: (callback: (info: { version: string }) => void) => void;
        onProgress: (callback: (progress: { percent: number; transferred: number; total: number }) => void) => void;
      };

      // Settings
      settings: {
        getAll: () => Promise<{
          success: boolean;
          settings?: Record<string, any>;
          error?: string;
        }>;
        get: (payload: { key: string; defaultValue?: any }) => Promise<{
          success: boolean;
          value?: any;
          error?: string;
        }>;
        set: (payload: { key: string; value: any }) => Promise<{
          success: boolean;
          error?: string;
        }>;
      };

      // Global hotkey
      hotkey: {
        get: () => Promise<{
          success: boolean;
          hotkey?: string;
        }>;
        set: (hotkey: string) => Promise<{
          success: boolean;
          error?: string;
        }>;
      };

      // Folder scanning for project auto-detection
      scanFolder: (payload: {
        folderPath: string;
        maxDepth?: number;
      }) => Promise<{
        success: boolean;
        projects?: any[];
        error?: string;
      }>;
      batchCreateProjects: (projects: Partial<Project>[]) => Promise<{
        success: boolean;
        results?: { id: string; success: boolean; error?: string }[];
        created?: number;
        error?: string;
      }>;

      // Detect project info from a single path
      detectProject: (projectPath: string) => Promise<{
        success: boolean;
        project?: {
          path: string;
          name: string;
          description: string;
          type: string;
          tags: string[];
          framework?: string;
        } | null;
        error?: string;
      }>;

      // Error logging
      logError: (payload: { message: string; stack: string }) => Promise<{
        success: boolean;
      }>;

      // Project Groups
      groups: {
        getAll: () => Promise<{
          success: boolean;
          groups?: ProjectGroup[];
          error?: string;
        }>;
        create: (group: Partial<ProjectGroup>) => Promise<{
          success: boolean;
          id?: string;
          error?: string;
        }>;
        update: (payload: { id: string; updates: Partial<ProjectGroup> }) => Promise<{
          success: boolean;
          changes?: number;
          error?: string;
        }>;
        delete: (id: string) => Promise<{
          success: boolean;
          changes?: number;
          error?: string;
        }>;
      };

      // Git operations
      git: {
        getStatus: (projectPath: string) => Promise<{
          success: boolean;
          status?: GitStatus;
          error?: string;
        }>;
        stage: (payload: { projectPath: string; files: string[] }) => Promise<{
          success: boolean;
          error?: string;
        }>;
        unstage: (payload: { projectPath: string; files: string[] }) => Promise<{
          success: boolean;
          error?: string;
        }>;
        commit: (payload: { projectPath: string; message: string }) => Promise<{
          success: boolean;
          commit?: string;
          summary?: { changes: number; insertions: number; deletions: number };
          error?: string;
        }>;
        push: (payload: { projectPath: string; remote?: string; branch?: string }) => Promise<{
          success: boolean;
          error?: string;
        }>;
        pull: (payload: { projectPath: string; remote?: string; branch?: string }) => Promise<{
          success: boolean;
          summary?: { changes: number; insertions: number; deletions: number };
          error?: string;
        }>;
        fetch: (payload: { projectPath: string; remote?: string; prune?: boolean }) => Promise<{
          success: boolean;
          error?: string;
        }>;
        getBranches: (projectPath: string) => Promise<{
          success: boolean;
          current?: string;
          local?: string[];
          remote?: string[];
          error?: string;
        }>;
        checkout: (payload: { projectPath: string; branch: string }) => Promise<{
          success: boolean;
          error?: string;
        }>;
        getDiff: (payload: { projectPath: string; file?: string; staged?: boolean }) => Promise<{
          success: boolean;
          diff?: string;
          error?: string;
        }>;
        discard: (payload: { projectPath: string; files: string[] }) => Promise<{
          success: boolean;
          error?: string;
        }>;
        getLog: (payload: { projectPath: string; maxCount?: number }) => Promise<{
          success: boolean;
          commits?: GitCommitInfo[];
          error?: string;
        }>;
      };
    };
  }
}

export interface ProjectGroup {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
  sortOrder?: number;
}

// Git types
export interface GitFileStatus {
  path: string;
  status: "staged" | "modified" | "deleted" | "untracked" | "conflicted";
}

export interface GitStatus {
  current: string | null;
  tracking: string | null;
  ahead: number;
  behind: number;
  isClean: boolean;
  hasRemote: boolean;
  remoteUrl: string | null;
  files: {
    staged: GitFileStatus[];
    modified: GitFileStatus[];
    deleted: GitFileStatus[];
    untracked: GitFileStatus[];
    conflicted: GitFileStatus[];
  };
  branches: string[];
}

export interface GitCommitInfo {
  hash: string;
  hashShort: string;
  message: string;
  author: string;
  date: string;
}

export interface GitBranches {
  current: string;
  local: string[];
  remote: string[];
}
