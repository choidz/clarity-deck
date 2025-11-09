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
      }) => Promise<{ success: boolean; error?: string }>;
      scanProject: (projectPath: string) => Promise<{
        success: boolean;
        status?: ProjectStatus;
        error?: string;
      }>;
    };
  }
}
