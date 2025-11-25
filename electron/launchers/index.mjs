import { launchVSCode } from "./vscode.mjs";
import {
  launchIntelliJ,
  launchWebStorm,
  launchRider,
  launchPyCharm,
} from "./jetbrains.mjs";
import { launchAndroidStudio } from "./android-studio.mjs";
import { launchVisualStudio } from "./visual-studio.mjs";
import { launchXcode, launchEclipse } from "./other-ides.mjs";

/**
 * Registry of all IDE launchers
 */
export const LAUNCHERS = {
  vscode: launchVSCode,
  intellij: launchIntelliJ,
  webstorm: launchWebStorm,
  androidstudio: launchAndroidStudio,
  xcode: launchXcode,
  visualstudio: launchVisualStudio,
  eclipse: launchEclipse,
  rider: launchRider,
  pycharm: launchPyCharm,
};

/**
 * Launch an IDE with the specified project path
 */
export async function launchIDE(ide, projectPath) {
  const launcher = LAUNCHERS[ide] ?? LAUNCHERS.vscode;
  const trace = [];

  try {
    await launcher(projectPath, trace);
    return { success: true, tried: trace };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to launch IDE";
    return { success: false, error: message, tried: trace };
  }
}
