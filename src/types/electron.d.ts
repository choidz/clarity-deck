import type { ProjectStatus } from "@/types/project";

export {};

declare global {
  interface Window {
    clarityDeck?: {
      platform: NodeJS.Platform;
      version: string;
      selectFolder: () => Promise<string | null>;
      openIDE: (payload: {
        ide: string;
        projectPath: string;
      }) => Promise<{
        success: boolean;
        error?: string;
        tried?: { cmd: string; args?: string[]; ok?: boolean; error?: string }[];
      }>;
      scanProject: (projectPath: string) => Promise<{
        success: boolean;
        status?: ProjectStatus;
        error?: string;
      }>;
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
      updateProjects: (projects: {
        id: string;
        name: string;
        path: string;
        preferredIde?: string;
      }[]) => void;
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
    };
  }
}
