import type { NavigatorScreenParams } from '@react-navigation/native';

import type { ScanResult } from '../cv/detector';
import type { Box, Material } from '../domain/types';

export type TabParams = {
  Home: undefined;
  Scan: undefined;
  Guide: undefined;
  Challenges: undefined;
  Progress: undefined;
};

/** The user's photo and where the object is in it. The result screen below keeps the file alive. */
export interface ItemPhoto {
  uri: string;
  width: number;
  height: number;
  box: Box;
}

export type RootParams = {
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  /** Without a scan the user picks the category by hand. */
  Result: { uri: string; scan: ScanResult } | undefined;
  Material: { material: Material };
  Object: { objectId: string };
  Lesson: { lessonId: string };
  Project: { projectId: string; objectId?: string; photo?: ItemPhoto };
  History: undefined;
  Settings: undefined;
};

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- React Navigation's documented pattern
    interface RootParamList extends RootParams {}
  }
}
