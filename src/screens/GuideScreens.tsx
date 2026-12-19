import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { findObject, LESSONS, OBJECTS, PROJECTS, projectsOfMaterial, type Lesson, type WasteObject } from '../content';
import { guidanceRepo, lessonRepo } from '../db/repositories';
import { MATERIALS } from '../domain/types';
import { searchable } from '../i18n/strings';
import type { RootParams } from '../navigation/types';
import { completeLesson } from '../services/activities';
import { useApp, useLanguage, useQuery, useT } from '../store/app';
import { Body, Button, Card, GuidanceView, Heading, MaterialIcon, ObjectDetails, Row, Screen } from '../ui/components';
import { ProjectCard, ProjectIdeas, ProjectStrip } from '../ui/projects';
import { useColors } from '../ui/theme';

function ObjectRows({ objects }: { objects: WasteObject[] }) {
  const t = useT();
  const language = useLanguage();
  const navigation = useNavigation();
  return objects.map((o) => (
    <Row
      key={o.id}
      left={<MaterialIcon material={o.material} size={32} />}
      title={o.name[language]}
      subtitle={t(o.material)}
      onPress={() => navigation.navigate('Object', { objectId: o.id })}
    />
  ));
}

function LessonRows({ lessons }: { lessons: Lesson[] }) {
  const language = useLanguage();
  const navigation = useNavigation();
  return lessons.map((l) => (
    <Row
      key={l.id}
      title={l.title[language]}
      subtitle={l.summary[language]}
      onPress={() => navigation.navigate('Lesson', { lessonId: l.id })}
      testID={`lesson-${l.id}`}
    />
  ));
}

export function GuideScreen() {
  const t = useT();
  const language = useLanguage();
  const navigation = useNavigation();
  const colors = useColors();
  const [query, setQuery] = useState('');
  const q = searchable(query.trim());

  const matches = (...texts: string[]) => texts.some((text) => searchable(text).includes(q));
  const objects = q ? OBJECTS.filter((o) => matches(o.name[language], t(o.material))) : [];
  const lessons = q ? LESSONS.filter((l) => matches(l.title[language], l.summary[language], ...l.body[language])) : [];
  const projects = q ? PROJECTS.filter((p) => matches(p.title[language], p.summary[language])) : [];
  const topics = [...new Set(LESSONS.map((l) => l.topic))].filter((topic) => topic !== 'material');

  return (
    <Screen>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('search')}
        accessibilityLabel={t('search')}
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        testID="guide-search"
        className="min-h-[48px] rounded-xl border border-line bg-card px-4 text-base text-ink"
      />
      {q ? (
        <>
          {objects.length + lessons.length + projects.length === 0 && <Body muted>{t('noResults', { q: query.trim() })}</Body>}
          {objects.length > 0 && (
            <Card>
              <Heading>{t('items')}</Heading>
              <ObjectRows objects={objects} />
            </Card>
          )}
          {projects.length > 0 && (
            <Card>
              <Heading>{t('ideasAll')}</Heading>
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </Card>
          )}
          {lessons.length > 0 && (
            <Card>
              <Heading>{t('lessons')}</Heading>
              <LessonRows lessons={lessons} />
            </Card>
          )}
        </>
      ) : (
        <>
          <Card>
            <Heading>{t('categories')}</Heading>
            {MATERIALS.map((material) => (
              <Row
                key={material}
                left={<MaterialIcon material={material} />}
                title={t(material)}
                onPress={() => navigation.navigate('Material', { material })}
                testID={`guide-${material}`}
              />
            ))}
          </Card>
          <ProjectStrip title={t('ideasAll')} projects={PROJECTS} />
          {topics.map((topic) => (
            <Card key={topic}>
              <Heading>{t(`topic_${topic}`)}</Heading>
              <LessonRows lessons={LESSONS.filter((l) => l.topic === topic)} />
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}

export function MaterialScreen() {
  const t = useT();
  const { material } = useRoute<RouteProp<RootParams, 'Material'>>().params;
  return (
    <Screen>
      <View className="flex-row items-center gap-3">
        <MaterialIcon material={material} size={56} />
        <Text accessibilityRole="header" className="text-2xl font-bold text-ink">
          {t(material)}
        </Text>
      </View>
      <Card>
        <Heading>{t('items')}</Heading>
        <ObjectRows objects={OBJECTS.filter((o) => o.material === material)} />
      </Card>
      <ProjectStrip title={t('ideasAll')} projects={projectsOfMaterial(material)} />
      <Card>
        <Heading>{t('lessons')}</Heading>
        <LessonRows lessons={LESSONS.filter((l) => l.material === material || l.topic === 'mistakes')} />
      </Card>
    </Screen>
  );
}

export function ObjectScreen() {
  const language = useLanguage();
  const region = useApp((s) => s.preferences.region);
  const object = findObject(useRoute<RouteProp<RootParams, 'Object'>>().params.objectId)!;
  const guidance = useQuery(
    useCallback((db) => guidanceRepo.find(db, object.id, object.material, region), [object, region]),
  );
  return (
    <Screen>
      <View className="flex-row items-center gap-3">
        <MaterialIcon material={object.material} size={56} />
        <Text accessibilityRole="header" className="flex-1 text-2xl font-bold text-ink">
          {object.name[language]}
        </Text>
      </View>
      <Card>{guidance !== undefined && <GuidanceView guidance={guidance} />}</Card>
      <ProjectIdeas objectId={object.id} />
      <Card>
        <ObjectDetails objectId={object.id} />
      </Card>
    </Screen>
  );
}

export function LessonScreen() {
  const t = useT();
  const language = useLanguage();
  const perform = useApp((s) => s.perform);
  const { lessonId } = useRoute<RouteProp<RootParams, 'Lesson'>>().params;
  const lesson = LESSONS.find((l) => l.id === lessonId)!;
  const read = useQuery(lessonRepo.readIds);
  const [justRead, setJustRead] = useState(false);

  async function markRead() {
    if (await perform((db) => completeLesson(db, lessonId))) setJustRead(true);
  }

  return (
    <Screen>
      <Text accessibilityRole="header" className="text-2xl font-bold text-ink">
        {lesson.title[language]}
      </Text>
      {read?.includes(lessonId) && <Text className="text-base font-semibold text-primary">{t('read')}</Text>}
      {lesson.body[language].map((paragraph) => (
        <Body key={paragraph}>{paragraph}</Body>
      ))}
      {/* Reading again on another day counts for that day's challenge. */}
      <Button
        icon="checkmark"
        label={t(justRead ? 'read' : 'markRead')}
        disabled={justRead}
        onPress={() => void markRead()}
        testID="mark-read"
      />
    </Screen>
  );
}
