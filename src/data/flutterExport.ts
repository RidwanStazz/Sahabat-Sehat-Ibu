import { FLUTTER_CORE_FILES, FlutterProjectFile } from './flutterCoreFiles';
import { FLUTTER_SCREEN_AND_GUIDE_FILES } from './flutterScreenFiles';

export type { FlutterProjectFile };

export const ALL_FLUTTER_FILES: FlutterProjectFile[] = [
  ...FLUTTER_CORE_FILES,
  ...FLUTTER_SCREEN_AND_GUIDE_FILES,
];

export function buildAllFlutterFilesBundle(): string {
  return ALL_FLUTTER_FILES.map(
    (file) => `====================================================================\nFILE: ${file.path}\n====================================================================\n\n${file.content}\n`,
  ).join('\n\n');
}
