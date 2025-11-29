import Database from "better-sqlite3";
import path from "node:path";
import { app } from "electron";
import fs from "node:fs";
import log from "electron-log";

/**
 * ProjectDatabase class manages SQLite database for Clarity Deck
 */
export class ProjectDatabase {
  constructor() {
    const userDataPath = app.getPath("userData");
    const dbPath = path.join(userDataPath, "clarity-deck.db");

    log.info(`[Database] Initializing database at: ${dbPath}`);

    // Ensure directory exists
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL"); // Better performance
    this.db.pragma("foreign_keys = ON");

    this.initTables();
    log.info("[Database] Database initialized successfully");
  }

  initTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS project_groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        color TEXT DEFAULT '#6366f1',
        created_at TEXT NOT NULL,
        sort_order INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        tags TEXT DEFAULT '[]',
        path TEXT NOT NULL,
        pinned INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        preferred_ide TEXT DEFAULT 'vscode',
        note TEXT DEFAULT '',
        dev_script TEXT DEFAULT '',
        scripts TEXT DEFAULT '[]',
        group_id TEXT DEFAULT NULL,
        sort_order INTEGER DEFAULT 0,
        FOREIGN KEY(group_id) REFERENCES project_groups(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS project_status (
        project_id TEXT PRIMARY KEY,
        scanned_at TEXT,
        git_branch TEXT,
        git_dirty INTEGER DEFAULT 0,
        last_commit_date TEXT,
        dependency_outdated INTEGER DEFAULT 0,
        dependency_tool TEXT,
        dependency_details TEXT,
        FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_projects_pinned ON projects(pinned);
      CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at);
      CREATE INDEX IF NOT EXISTS idx_projects_name ON projects(name);

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    // Migration: add scripts column if it doesn't exist
    try {
      const tableInfo = this.db.prepare("PRAGMA table_info(projects)").all();
      const hasScripts = tableInfo.some(col => col.name === "scripts");
      if (!hasScripts) {
        this.db.exec("ALTER TABLE projects ADD COLUMN scripts TEXT DEFAULT '[]'");
        log.info("[Database] Added scripts column to projects table");
      }

      // Migration: add group_id column if it doesn't exist
      const hasGroupId = tableInfo.some(col => col.name === "group_id");
      if (!hasGroupId) {
        this.db.exec("ALTER TABLE projects ADD COLUMN group_id TEXT DEFAULT NULL");
        log.info("[Database] Added group_id column to projects table");
      }

      // Migration: add sort_order column if it doesn't exist
      const hasSortOrder = tableInfo.some(col => col.name === "sort_order");
      if (!hasSortOrder) {
        this.db.exec("ALTER TABLE projects ADD COLUMN sort_order INTEGER DEFAULT 0");
        log.info("[Database] Added sort_order column to projects table");
      }

      // Create indices for new columns (after migration ensures columns exist)
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_projects_group_id ON projects(group_id);
        CREATE INDEX IF NOT EXISTS idx_project_groups_sort_order ON project_groups(sort_order);
      `);
    } catch (error) {
      log.warn(`[Database] Migration check failed: ${error.message}`);
    }
  }

  // ==================== Project Groups ====================

  /**
   * Get all project groups
   */
  getAllGroups() {
    const stmt = this.db.prepare(`
      SELECT * FROM project_groups
      ORDER BY sort_order ASC, created_at DESC
    `);

    const rows = stmt.all();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      color: row.color,
      createdAt: row.created_at,
      sortOrder: row.sort_order,
    }));
  }

  /**
   * Create a new project group
   */
  createGroup(group) {
    const stmt = this.db.prepare(`
      INSERT INTO project_groups (id, name, description, color, created_at, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    try {
      const createdAt = group.createdAt || new Date().toISOString();
      const sortOrder = group.sortOrder ?? 0;

      stmt.run(
        group.id,
        group.name,
        group.description || "",
        group.color || "#6366f1",
        createdAt,
        sortOrder
      );
      log.info(`[Database] Created group: ${group.name} (${group.id})`);
      return { success: true, id: group.id };
    } catch (error) {
      log.error(`[Database] Failed to create group: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update a project group
   */
  updateGroup(id, updates) {
    const fields = [];
    const values = [];

    if (updates.name !== undefined) {
      fields.push("name = ?");
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push("description = ?");
      values.push(updates.description);
    }
    if (updates.color !== undefined) {
      fields.push("color = ?");
      values.push(updates.color);
    }
    if (updates.sortOrder !== undefined) {
      fields.push("sort_order = ?");
      values.push(updates.sortOrder);
    }

    if (fields.length === 0) {
      return { success: true };
    }

    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE project_groups
      SET ${fields.join(", ")}
      WHERE id = ?
    `);

    try {
      const info = stmt.run(...values);
      log.info(`[Database] Updated group: ${id}`);
      return { success: true, changes: info.changes };
    } catch (error) {
      log.error(`[Database] Failed to update group: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete a project group
   */
  deleteGroup(id) {
    const stmt = this.db.prepare("DELETE FROM project_groups WHERE id = ?");

    try {
      const info = stmt.run(id);
      log.info(`[Database] Deleted group: ${id}`);
      return { success: true, changes: info.changes };
    } catch (error) {
      log.error(`[Database] Failed to delete group: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all projects with their status
   */
  getAllProjects() {
    const stmt = this.db.prepare(`
      SELECT
        p.*,
        ps.scanned_at,
        ps.git_branch,
        ps.git_dirty,
        ps.last_commit_date,
        ps.dependency_outdated,
        ps.dependency_tool,
        ps.dependency_details
      FROM projects p
      LEFT JOIN project_status ps ON p.id = ps.project_id
      ORDER BY p.pinned DESC, p.sort_order ASC, p.created_at DESC
    `);

    const rows = stmt.all();

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      tags: JSON.parse(row.tags),
      path: row.path,
      pinned: Boolean(row.pinned),
      createdAt: row.created_at,
      preferredIde: row.preferred_ide,
      note: row.note,
      devScript: row.dev_script || undefined,
      scripts: row.scripts ? JSON.parse(row.scripts) : [],
      groupId: row.group_id || null,
      sortOrder: row.sort_order || 0,
      status: row.scanned_at ? {
        scannedAt: row.scanned_at,
        gitBranch: row.git_branch,
        gitDirty: Boolean(row.git_dirty),
        lastCommitDate: row.last_commit_date,
        dependencyOutdated: Boolean(row.dependency_outdated),
        dependencyTool: row.dependency_tool,
        dependencyDetails: row.dependency_details
      } : undefined
    }));
  }

  /**
   * Get a single project by ID
   */
  getProject(id) {
    const projects = this.getAllProjects();
    return projects.find(p => p.id === id);
  }

  /**
   * Create a new project
   */
  createProject(project) {
    const stmt = this.db.prepare(`
      INSERT INTO projects (
        id, name, description, tags, path, pinned,
        created_at, preferred_ide, note, dev_script, scripts, group_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      // Ensure createdAt is a string (Date objects can't be bound to SQLite)
      let createdAt = project.createdAt;
      if (createdAt instanceof Date) {
        createdAt = createdAt.toISOString();
      } else if (!createdAt) {
        createdAt = new Date().toISOString();
      }

      // Ensure tags is a JSON string
      const tags = Array.isArray(project.tags)
        ? JSON.stringify(project.tags)
        : (project.tags || "[]");

      // Ensure scripts is a JSON string
      const scripts = Array.isArray(project.scripts)
        ? JSON.stringify(project.scripts)
        : (project.scripts || "[]");

      stmt.run(
        project.id,
        project.name,
        project.description || "",
        tags,
        project.path,
        project.pinned ? 1 : 0,
        createdAt,
        project.preferredIde || "vscode",
        project.note || "",
        project.devScript || "",
        scripts,
        project.groupId || null
      );
      log.info(`[Database] Created project: ${project.name} (${project.id})`);
      return { success: true, id: project.id };
    } catch (error) {
      log.error(`[Database] Failed to create project: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update an existing project
   */
  updateProject(id, updates) {
    const fields = [];
    const values = [];

    if (updates.name !== undefined) {
      fields.push("name = ?");
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push("description = ?");
      values.push(updates.description);
    }
    if (updates.tags !== undefined) {
      fields.push("tags = ?");
      values.push(JSON.stringify(updates.tags));
    }
    if (updates.path !== undefined) {
      fields.push("path = ?");
      values.push(updates.path);
    }
    if (updates.pinned !== undefined) {
      fields.push("pinned = ?");
      values.push(updates.pinned ? 1 : 0);
    }
    if (updates.preferredIde !== undefined) {
      fields.push("preferred_ide = ?");
      values.push(updates.preferredIde);
    }
    if (updates.note !== undefined) {
      fields.push("note = ?");
      values.push(updates.note);
    }
    if (updates.devScript !== undefined) {
      fields.push("dev_script = ?");
      values.push(updates.devScript);
    }
    if (updates.scripts !== undefined) {
      fields.push("scripts = ?");
      values.push(JSON.stringify(updates.scripts));
    }
    if (updates.groupId !== undefined) {
      fields.push("group_id = ?");
      values.push(updates.groupId);
    }
    if (updates.sortOrder !== undefined) {
      fields.push("sort_order = ?");
      values.push(updates.sortOrder);
    }

    if (fields.length === 0) {
      return { success: true };
    }

    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE projects
      SET ${fields.join(", ")}
      WHERE id = ?
    `);

    try {
      const info = stmt.run(...values);
      log.info(`[Database] Updated project: ${id}`);
      return { success: true, changes: info.changes };
    } catch (error) {
      log.error(`[Database] Failed to update project: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete a project
   */
  deleteProject(id) {
    const stmt = this.db.prepare("DELETE FROM projects WHERE id = ?");

    try {
      const info = stmt.run(id);
      log.info(`[Database] Deleted project: ${id}`);
      return { success: true, changes: info.changes };
    } catch (error) {
      log.error(`[Database] Failed to delete project: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update sort order for multiple projects at once
   * @param {Array<{id: string, sortOrder: number}>} orders - Array of project IDs and their new sort orders
   */
  updateProjectsOrder(orders) {
    const stmt = this.db.prepare("UPDATE projects SET sort_order = ? WHERE id = ?");

    const updateMany = this.db.transaction((ordersList) => {
      for (const { id, sortOrder } of ordersList) {
        stmt.run(sortOrder, id);
      }
    });

    try {
      updateMany(orders);
      log.info(`[Database] Updated sort order for ${orders.length} projects`);
      return { success: true, updated: orders.length };
    } catch (error) {
      log.error(`[Database] Failed to update projects order: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update project status (scan results)
   */
  updateProjectStatus(projectId, status) {
    const stmt = this.db.prepare(`
      INSERT INTO project_status (
        project_id, scanned_at, git_branch, git_dirty,
        last_commit_date, dependency_outdated, dependency_tool, dependency_details
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(project_id) DO UPDATE SET
        scanned_at = excluded.scanned_at,
        git_branch = excluded.git_branch,
        git_dirty = excluded.git_dirty,
        last_commit_date = excluded.last_commit_date,
        dependency_outdated = excluded.dependency_outdated,
        dependency_tool = excluded.dependency_tool,
        dependency_details = excluded.dependency_details
    `);

    try {
      stmt.run(
        projectId,
        status.scannedAt || new Date().toISOString(),
        status.gitBranch || null,
        status.gitDirty ? 1 : 0,
        status.lastCommitDate || null,
        status.dependencyOutdated ? 1 : 0,
        status.dependencyTool || null,
        status.dependencyDetails || null
      );
      log.info(`[Database] Updated status for project: ${projectId}`);
      return { success: true };
    } catch (error) {
      log.error(`[Database] Failed to update project status: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Import projects from JSON (for migration)
   */
  importProjects(projects) {
    const insert = this.db.prepare(`
      INSERT OR REPLACE INTO projects (
        id, name, description, tags, path, pinned,
        created_at, preferred_ide, note, dev_script, scripts
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const importMany = this.db.transaction((projectsList) => {
      for (const project of projectsList) {
        // Ensure createdAt is a string
        let createdAt = project.createdAt;
        if (createdAt instanceof Date) {
          createdAt = createdAt.toISOString();
        } else if (!createdAt) {
          createdAt = new Date().toISOString();
        }

        // Ensure tags is a JSON string
        const tags = Array.isArray(project.tags)
          ? JSON.stringify(project.tags)
          : (project.tags || "[]");

        // Ensure scripts is a JSON string
        const scripts = Array.isArray(project.scripts)
          ? JSON.stringify(project.scripts)
          : (project.scripts || "[]");

        insert.run(
          project.id,
          project.name,
          project.description || "",
          tags,
          project.path,
          project.pinned ? 1 : 0,
          createdAt,
          project.preferredIde || "vscode",
          project.note || "",
          project.devScript || "",
          scripts
        );

        if (project.status) {
          this.updateProjectStatus(project.id, project.status);
        }
      }
    });

    try {
      importMany(projects);
      log.info(`[Database] Imported ${projects.length} projects`);
      return { success: true, count: projects.length };
    } catch (error) {
      log.error(`[Database] Failed to import projects: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Export all projects to JSON
   */
  exportProjects() {
    try {
      const projects = this.getAllProjects();
      log.info(`[Database] Exported ${projects.length} projects`);
      return { success: true, projects };
    } catch (error) {
      log.error(`[Database] Failed to export projects: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get a setting value
   */
  getSetting(key, defaultValue = null) {
    try {
      const stmt = this.db.prepare("SELECT value FROM settings WHERE key = ?");
      const row = stmt.get(key);
      if (row) {
        try {
          return JSON.parse(row.value);
        } catch {
          return row.value;
        }
      }
      return defaultValue;
    } catch (error) {
      log.error(`[Database] Failed to get setting: ${error.message}`);
      return defaultValue;
    }
  }

  /**
   * Set a setting value
   */
  setSetting(key, value) {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO settings (key, value)
        VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `);
      const serialized = typeof value === "string" ? value : JSON.stringify(value);
      stmt.run(key, serialized);
      log.info(`[Database] Setting saved: ${key}`);
      return { success: true };
    } catch (error) {
      log.error(`[Database] Failed to save setting: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all settings
   */
  getAllSettings() {
    try {
      const stmt = this.db.prepare("SELECT key, value FROM settings");
      const rows = stmt.all();
      const settings = {};
      for (const row of rows) {
        try {
          settings[row.key] = JSON.parse(row.value);
        } catch {
          settings[row.key] = row.value;
        }
      }
      return { success: true, settings };
    } catch (error) {
      log.error(`[Database] Failed to get all settings: ${error.message}`);
      return { success: false, error: error.message, settings: {} };
    }
  }

  /**
   * Close the database connection
   */
  close() {
    this.db.close();
    log.info("[Database] Database connection closed");
  }
}
