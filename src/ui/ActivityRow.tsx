import type { ReactNode } from 'react';

import { findObject } from '../content';
import { effectiveMaterial, type WasteActivity } from '../domain/types';
import { useLanguage, useT } from '../store/app';
import { MaterialIcon, Row } from './components';

export function ActivityRow({ activity, right }: { activity: WasteActivity; right?: ReactNode }) {
  const t = useT();
  const language = useLanguage();
  const material = effectiveMaterial(activity);
  if (!material) return null;
  const details = [
    t(material),
    new Date(activity.activityDate).toLocaleString(language, { dateStyle: 'medium', timeStyle: 'short' }),
    activity.confidence === null
      ? t('manualTag')
      : activity.correctedCategory
        ? t('correctedTag')
        : `${Math.round(activity.confidence * 100)}%`,
  ];
  return (
    <Row
      left={<MaterialIcon material={material} />}
      title={findObject(activity.objectClass)?.name[language] ?? t(material)}
      subtitle={details.join(' · ')}
      right={right}
    />
  );
}
