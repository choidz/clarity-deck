import { simpleGit } from "simple-git";
import log from "electron-log";

/**
 * Git Manager for handling git operations
 */
export class GitManager {
  /**
   * Get git instance for a project path
   */
  getGit(projectPath) {
    return simpleGit(projectPath);
  }

  /**
   * Get detailed git status including changed files
   */
  async getStatus(projectPath) {
    try {
      const git = this.getGit(projectPath);
      const status = await git.status();
      const branches = await git.branchLocal();

      // Get remote info
      let remoteUrl = null;
      let hasRemote = false;
      try {
        const remotes = await git.getRemotes(true);
        if (remotes.length > 0) {
          remoteUrl = remotes[0].refs.fetch || remotes[0].refs.push;
          hasRemote = true;
        }
      } catch (e) {
        // No remotes configured
      }

      // Get ahead/behind info
      let ahead = 0;
      let behind = 0;
      if (status.tracking) {
        try {
          const trackingBranch = status.tracking;
          ahead = status.ahead || 0;
          behind = status.behind || 0;
        } catch (e) {
          // Tracking info not available
        }
      }

      return {
        success: true,
        status: {
          current: status.current,
          tracking: status.tracking,
          ahead,
          behind,
          isClean: status.isClean(),
          hasRemote,
          remoteUrl,
          files: {
            staged: status.staged.map((file) => ({
              path: file,
              status: "staged",
            })),
            modified: status.modified
              .filter((f) => !status.staged.includes(f))
              .map((file) => ({
                path: file,
                status: "modified",
              })),
            deleted: status.deleted
              .filter((f) => !status.staged.includes(f))
              .map((file) => ({
                path: file,
                status: "deleted",
              })),
            untracked: status.not_added.map((file) => ({
              path: file,
              status: "untracked",
            })),
            conflicted: status.conflicted.map((file) => ({
              path: file,
              status: "conflicted",
            })),
          },
          branches: branches.all,
        },
      };
    } catch (error) {
      log.error(`[GitManager] Failed to get status: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stage files for commit
   */
  async stageFiles(projectPath, files) {
    try {
      const git = this.getGit(projectPath);
      await git.add(files);
      log.info(`[GitManager] Staged ${files.length} files`);
      return { success: true };
    } catch (error) {
      log.error(`[GitManager] Failed to stage files: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Unstage files
   */
  async unstageFiles(projectPath, files) {
    try {
      const git = this.getGit(projectPath);
      await git.reset(["HEAD", "--", ...files]);
      log.info(`[GitManager] Unstaged ${files.length} files`);
      return { success: true };
    } catch (error) {
      log.error(`[GitManager] Failed to unstage files: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Commit staged changes
   */
  async commit(projectPath, message) {
    try {
      const git = this.getGit(projectPath);
      const result = await git.commit(message);
      log.info(`[GitManager] Committed: ${result.commit}`);
      return {
        success: true,
        commit: result.commit,
        summary: {
          changes: result.summary.changes,
          insertions: result.summary.insertions,
          deletions: result.summary.deletions,
        },
      };
    } catch (error) {
      log.error(`[GitManager] Failed to commit: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Push to remote
   */
  async push(projectPath, remote = "origin", branch = null) {
    try {
      const git = this.getGit(projectPath);
      const status = await git.status();
      const targetBranch = branch || status.current;

      await git.push(remote, targetBranch);
      log.info(`[GitManager] Pushed to ${remote}/${targetBranch}`);
      return { success: true };
    } catch (error) {
      log.error(`[GitManager] Failed to push: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Pull from remote
   */
  async pull(projectPath, remote = "origin", branch = null) {
    try {
      const git = this.getGit(projectPath);
      const status = await git.status();
      const targetBranch = branch || status.current;

      const result = await git.pull(remote, targetBranch);
      log.info(
        `[GitManager] Pulled from ${remote}/${targetBranch}: ${result.summary.changes} changes`
      );
      return {
        success: true,
        summary: {
          changes: result.summary.changes,
          insertions: result.summary.insertions,
          deletions: result.summary.deletions,
        },
      };
    } catch (error) {
      log.error(`[GitManager] Failed to pull: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Fetch from remote
   */
  async fetch(projectPath, remote = "origin", prune = true) {
    try {
      const git = this.getGit(projectPath);
      const options = prune ? ["--prune"] : [];
      await git.fetch(remote, options);
      log.info(`[GitManager] Fetched from ${remote}`);
      return { success: true };
    } catch (error) {
      log.error(`[GitManager] Failed to fetch: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all branches (local and remote)
   */
  async getBranches(projectPath) {
    try {
      const git = this.getGit(projectPath);
      const local = await git.branchLocal();
      const all = await git.branch(["-a"]);

      // Parse remote branches
      const remoteBranches = all.all
        .filter((b) => b.startsWith("remotes/"))
        .map((b) => b.replace(/^remotes\//, ""));

      return {
        success: true,
        current: local.current,
        local: local.all,
        remote: remoteBranches,
      };
    } catch (error) {
      log.error(`[GitManager] Failed to get branches: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Checkout branch
   */
  async checkout(projectPath, branch) {
    try {
      const git = this.getGit(projectPath);

      // Check if it's a remote branch that needs to be checked out locally
      if (branch.startsWith("origin/")) {
        const localBranch = branch.replace("origin/", "");
        await git.checkout(["-b", localBranch, branch]);
        log.info(`[GitManager] Checked out new local branch: ${localBranch}`);
      } else {
        await git.checkout(branch);
        log.info(`[GitManager] Checked out branch: ${branch}`);
      }

      return { success: true };
    } catch (error) {
      log.error(`[GitManager] Failed to checkout: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get file diff
   */
  async getDiff(projectPath, file = null, staged = false) {
    try {
      const git = this.getGit(projectPath);
      const options = staged ? ["--cached"] : [];
      if (file) {
        options.push("--", file);
      }
      const diff = await git.diff(options);
      return { success: true, diff };
    } catch (error) {
      log.error(`[GitManager] Failed to get diff: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Discard changes in a file
   */
  async discardChanges(projectPath, files) {
    try {
      const git = this.getGit(projectPath);
      await git.checkout(["--", ...files]);
      log.info(`[GitManager] Discarded changes in ${files.length} files`);
      return { success: true };
    } catch (error) {
      log.error(`[GitManager] Failed to discard changes: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get recent commits
   */
  async getLog(projectPath, maxCount = 10) {
    try {
      const git = this.getGit(projectPath);
      const logResult = await git.log({ maxCount });

      return {
        success: true,
        commits: logResult.all.map((commit) => ({
          hash: commit.hash,
          hashShort: commit.hash.substring(0, 7),
          message: commit.message,
          author: commit.author_name,
          date: commit.date,
        })),
      };
    } catch (error) {
      log.error(`[GitManager] Failed to get log: ${error.message}`);
      return { success: false, error: error.message };
    }
  }
}
