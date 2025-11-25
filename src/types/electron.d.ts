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
      }) => Promise<{
        success: boolean;
        error?: string;
      }>;

      // Tray updates
      updateProjects: (projects: {
        id: string;
        name: string;
        path: string;
        preferredIde?: string;
      }[]) => void;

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

      // Error logging
      logError: (payload: { message: string; stack: string }) => Promise<{
        success: boolean;
      }>;
    };
  }
}
