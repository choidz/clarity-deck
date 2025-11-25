/**
 * Migration utility to move data from localStorage to SQLite
 */

const STORAGE_KEY = "clarity-deck-projects";

export interface OldProject {
  id: string;
  name: string;
  description: string;
  tags: string[];
  path: string;
  pinned: boolean;
  createdAt: string;
  preferredIde?: string;
  note?: string;
  devScript?: string;
  status?: any;
}

/**
 * Check if there's data in localStorage that needs migration
 */
export function hasLocalStorageData(): boolean {
  if (typeof window === "undefined") return false;
  const data = localStorage.getItem(STORAGE_KEY);
  return data !== null && data !== "";
}

/**
 * Get projects from localStorage
 */
export function getLocalStorageProjects(): OldProject[] {
  if (typeof window === "undefined") return [];

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];

    const projects = JSON.parse(data);
    return Array.isArray(projects) ? projects : [];
  } catch (error) {
    console.error("Failed to parse localStorage projects:", error);
    return [];
  }
}

/**
 * Migrate projects from localStorage to SQLite
 */
export async function migrateToSQLite(): Promise<{
  success: boolean;
  count: number;
  error?: string;
}> {
  if (!window.clarityDeck) {
    return {
      success: false,
      count: 0,
      error: "Clarity Deck API not available",
    };
  }

  const oldProjects = getLocalStorageProjects();
  if (oldProjects.length === 0) {
    return { success: true, count: 0 };
  }

  try {
    // Import projects to SQLite
    let successCount = 0;

    for (const project of oldProjects) {
      const result = await window.clarityDeck.createProject({
        id: project.id,
        name: project.name,
        description: project.description,
        tags: project.tags,
        path: project.path,
        pinned: project.pinned,
        createdAt: project.createdAt,
        preferredIde: project.preferredIde,
        note: project.note,
        devScript: project.devScript,
        status: project.status,
      });

      if (result.success) {
        successCount++;
      }
    }

    // Clear localStorage after successful migration
    if (successCount === oldProjects.length) {
      localStorage.removeItem(STORAGE_KEY);
      console.log(`Successfully migrated ${successCount} projects to SQLite`);
    }

    return {
      success: true,
      count: successCount,
    };
  } catch (error) {
    console.error("Migration failed:", error);
    return {
      success: false,
      count: 0,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Clear localStorage data
 */
export function clearLocalStorage(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
