export {};

declare global {
  interface Window {
    clarityDeck?: {
      platform: NodeJS.Platform;
      version: string;
      selectFolder: () => Promise<string | null>;
      openVSCode: (projectPath: string) => Promise<{ success: boolean; error?: string }>;
    };
  }
}
