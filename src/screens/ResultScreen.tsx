import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { randomUUID } from 'expo-crypto';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { findObject, findSpecialItem, genericObject, LESSONS, OBJECTS } from '../content';
import { guidanceRepo } from '../db/repositories';
import type { Detection, Material } from '../domain/types';
import type { ItemPhoto, RootParams } from '../navigation/types';
import { confirmActivity } from '../services/activities';
import { discardPhoto } from '../services/files';
import { useApp, useLanguage, useQuery, useT } from '../store/app';
import {
  Body,
  Button,
  Card,
  Chip,
  Chips,
  GuidanceView,
  Heading,
  MaterialChips,
  MaterialIcon,
  Notice,
  ObjectDetails,
  Row,
  Screen,
} from '../ui/components';
import { DetectionImage } from '../ui/DetectionImage';
import { ProjectIdeas } from '../ui/projects';

const DARK_PHOTO = 0.2;

export function ResultScreen() {
  const t = useT();
  const language = useLanguage();
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootParams, 'Result'>>();
  const scan = params?.scan;
  const uri = params?.uri;
  const detections = scan?.detections ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(detections[0]?.id ?? null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const selected = detections.find((d) => d.id === selectedId);

  useEffect(() => () => void (uri && discardPhoto(uri)), [uri]);

  const nameOf = (d: Detection) =>
    (findObject(d.objectClass) ?? findSpecialItem(d.objectClass))?.name[language] ?? t('unknownItem');
  const again = (
    <Button
      kind="secondary"
      icon="camera"
      label={t('scanNow')}
      onPress={() => navigation.navigate('Tabs', { screen: 'Scan' })}
    />
  );

  return (
    <Screen>
      {scan && uri && (
        <DetectionImage
          uri={uri}
          width={scan.width}
          height={scan.height}
          detections={detections}
          selectedId={selectedId}
          nameOf={nameOf}
          onSelect={setSelectedId}
        />
      )}
      {scan && scan.brightness < DARK_PHOTO && <Notice icon="moon">{t('darkPhoto')}</Notice>}
      {scan && detections.length === 0 && (
        <Card>
          <Heading>{t('nothingFound')}</Heading>
          <Body>{t('nothingFoundHint')}</Body>
          {again}
        </Card>
      )}
      {detections.length > 0 && (
        <Text accessibilityRole="header" className="text-lg font-bold text-ink" testID="found">
          {detections.length === 1 ? t('foundOne') : t('found', { n: detections.length })}
        </Text>
      )}
      {detections.length > 1 && (
        <Chips>
          {detections.map((d, i) => (
            <Chip
              key={d.id}
              label={`${i + 1}. ${nameOf(d)}`}
              icon={savedIds.includes(d.id) ? 'checkmark' : undefined}
              selected={d.id === selectedId}
              onPress={() => setSelectedId(d.id)}
            />
          ))}
        </Chips>
      )}
      <Answer
        key={selectedId ?? 'manual'}
        detection={selected}
        photo={scan && uri && selected ? { uri, width: scan.width, height: scan.height, box: selected.box } : undefined}
        saved={savedIds.includes(selectedId ?? 'manual')}
        onSaved={() => setSavedIds((ids) => [...ids, selectedId ?? 'manual'])}
      />
      {detections.length > 0 && again}
    </Screen>
  );
}

/** One object: what it seems to be, what to do with it, and confirm or correct. */
function Answer(props: { detection?: Detection; photo?: ItemPhoto; saved: boolean; onSaved: () => void }) {
  const { detection, photo, saved, onSaved } = props;
  const t = useT();
  const language = useLanguage();
  const navigation = useNavigation();
  const perform = useApp((s) => s.perform);
  const region = useApp((s) => s.preferences.region);

  // A result below the threshold is never offered as an answer: the user has to choose.
  const special = detection && detection.level !== 'low' ? findSpecialItem(detection.objectClass) : undefined;
  const trusted = detection?.material && detection.level !== 'low' ? detection : undefined;
  const [material, setMaterial] = useState<Material | null>(trusted?.material ?? null);
  const [objectClass, setObjectClass] = useState<string | null>(trusted?.objectClass ?? null);
  const [correcting, setCorrecting] = useState(!trusted && !special);
  const [saving, setSaving] = useState(false);

  const guidance = useQuery(
    useCallback(
      async (db) => (material && objectClass ? guidanceRepo.find(db, objectClass, material, region) : null),
      [material, objectClass, region],
    ),
  );
  const lesson = material && LESSONS.find((l) => l.topic === 'material' && l.material === material);

  function choose(m: Material) {
    setMaterial(m);
    setObjectClass(m === detection?.material ? detection.objectClass : genericObject(m));
  }

  async function save() {
    if (!material || !objectClass || saving) return;
    setSaving(true);
    const ok = await perform((db) =>
      confirmActivity(
        db,
        {
          material,
          objectClass,
          detected: detection && { material: detection.material, confidence: detection.confidence },
        },
        { id: randomUUID(), region },
      ),
    );
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <>
      <Card>
        {detection && (
          <View className="gap-2">
            {trusted && material && objectClass && (
              <View className="flex-row items-center gap-3">
                <MaterialIcon material={material} size={48} />
                <View className="flex-1">
                  <Text className="text-xl font-bold text-ink" testID="object-name">
                    {findObject(objectClass)?.name[language]}
                  </Text>
                  <Text className="text-base text-muted">{t(material)}</Text>
                </View>
              </View>
            )}
            {special && (
              <View className="gap-2" testID="special">
                <Heading>{special.name[language]}</Heading>
                {special.advice[language].map((line) => (
                  <Body key={line}>{line}</Body>
                ))}
              </View>
            )}
            {detection.mapping !== 'identified' ? (
              <Notice icon="help-circle">
                {t(detection.mapping === 'unsupported' ? 'unsupportedItem' : 'unknownItem')}
              </Notice>
            ) : detection.level === 'high' ? (
              <Text className="text-base font-semibold text-primary">{t('levelHigh')}</Text>
            ) : (
              <Notice icon="alert-circle">{t(detection.level === 'low' ? 'levelLow' : 'levelUncertain')}</Notice>
            )}
            <Text className="text-base text-ink" testID="confidence">
              {t('confidence', { n: Math.round(detection.confidence * 100) })}
            </Text>
            <Text className="text-sm text-muted">{t('confidenceNote')}</Text>
          </View>
        )}

        {!saved && correcting && (
          <View className="gap-2">
            <Heading>{t('whichMaterial')}</Heading>
            <MaterialChips value={material} onChange={choose} />
          </View>
        )}
        {!saved && material && (
          <View className="gap-2">
            <Heading>{t('whichObject')}</Heading>
            <Chips label={t('whichObject')}>
              {OBJECTS.filter((o) => o.material === material).map((o) => (
                <Chip
                  key={o.id}
                  label={o.name[language]}
                  selected={objectClass === o.id}
                  onPress={() => setObjectClass(o.id)}
                  testID={`object-${o.id}`}
                />
              ))}
            </Chips>
          </View>
        )}

        {saved ? (
          <Text accessibilityLiveRegion="polite" className="text-base font-semibold text-primary" testID="saved">
            {t('saved')}
          </Text>
        ) : (
          <>
            {/* Nothing to record for a battery, unless the user says it is something else. */}
            {!(special && !correcting) && (
              <Button
                icon="checkmark"
                label={t('confirm')}
                disabled={!material || saving}
                onPress={() => void save()}
                testID="confirm"
              />
            )}
            {!correcting && (
              <Button
                kind="secondary"
                icon="create"
                label={t('correct')}
                onPress={() => setCorrecting(true)}
                testID="correct"
              />
            )}
          </>
        )}
      </Card>
      {objectClass && <ProjectIdeas objectId={objectClass} photo={photo} />}
      {objectClass && (
        <Card>
          <Heading>{t('guide')}</Heading>
          {guidance !== undefined && <GuidanceView guidance={guidance} />}
          <ObjectDetails objectId={objectClass} />
          {lesson && (
            <Row
              title={t('learnMore')}
              subtitle={lesson.title[language]}
              onPress={() => navigation.navigate('Lesson', { lessonId: lesson.id })}
            />
          )}
        </Card>
      )}
    </>
  );
}
