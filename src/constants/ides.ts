export type IdeKey =
  | "vscode"
  | "intellij"
  | "webstorm"
  | "androidstudio"
  | "xcode"
  | "visualstudio"
  | "eclipse"
  | "rider"
  | "pycharm";

export interface IdeMeta {
  id: IdeKey;
  label: string;
  icon: string; // lucide icon name or fallback text
  description: string;
  command: string; // identifier for IPC handling
}

export const IDE_LIST: IdeMeta[] = [
  {
    id: "vscode",
    label: "VS Code",
    icon: "code",
    description: "code <path> / open -a \"Visual Studio Code\"",
    command: "vscode",
  },
  {
    id: "intellij",
    label: "IntelliJ",
    icon: "book",
    description: "idea command line launcher",
    command: "intellij",
  },
  {
    id: "webstorm",
    label: "WebStorm",
    icon: "sparkles",
    description: "webstorm command line launcher",
    command: "webstorm",
  },
  {
    id: "androidstudio",
    label: "Android Studio",
    icon: "smartphone",
    description: "studio command line launcher",
    command: "androidstudio",
  },
  {
    id: "xcode",
    label: "Xcode",
    icon: "apple",
    description: "xed <path>",
    command: "xcode",
  },
  {
    id: "visualstudio",
    label: "Visual Studio",
    icon: "square",
    description: "devenv /command",
    command: "visualstudio",
  },
  {
    id: "eclipse",
    label: "Eclipse",
    icon: "layers",
    description: "eclipse -data <workspace>",
    command: "eclipse",
  },
  {
    id: "rider",
    label: "Rider",
    icon: "cpu",
    description: "rider <path>",
    command: "rider",
  },
  {
    id: "pycharm",
    label: "PyCharm",
    icon: "book-open",
    description: "pycharm <path>",
    command: "pycharm",
  },
];

export const IDE_LABELS = IDE_LIST.reduce(
  (acc, ide) => {
    acc[ide.id] = ide.label;
    return acc;
  },
  {} as Record<IdeKey, string>
);
