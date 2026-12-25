import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { memo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { projectsFor, type Project } from '../content';
import { OBJECT_ART, PROJECT_ART } from '../content/art';
import type { ItemPhoto } from '../navigation/types';
import { useLanguage, useT } from '../store/app';
import { Body, Heading } from './components';
import { useColors } from './theme';

/** Leaves the edge of the next card visible on a small phone. */
const CARD_WIDTH = 290;

/** One of the drawings in content/art.ts. They are all 320 x 200. */
export const Art = memo(function Art({ xml, label }: { xml: string; label?: string }) {
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      className="w-full overflow-hidden rounded-xl"
      style={{ aspectRatio: 1.6 }}
    >
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
});

/** Where to start the photo on one axis: centred on the object, without leaving a gap at either end. */
const offset = (view: number, photo: number, centre: number) => Math.min(0, Math.max(view - photo, view / 2 - centre));

/** The user's photo, cut to the recognized object with a little margin. */
function ItemCrop({ photo, label }: { photo: ItemPhoto; label: string }) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const { box } = photo;
  // Shows the whole object where possible, but always fills the frame.
  const scale = Math.max(
    Math.min(view.width / (box.width * 1.15), view.height / (box.height * 1.15)),
    view.width / photo.width,
    view.height / photo.height,
  );
  return (
    <View
      className="w-full overflow-hidden rounded-xl bg-black"
      style={{ aspectRatio: 1.6 }}
      onLayout={(e) => setView(e.nativeEvent.layout)}
    >
      {view.width > 0 && (
        <Image
          source={{ uri: photo.uri }}
          accessibilityLabel={label}
          testID="item-photo"
          style={{
            position: 'absolute',
            width: photo.width * scale,
            height: photo.height * scale,
            left: offset(view.width, photo.width * scale, (box.x + box.width / 2) * scale),
            top: offset(view.height, photo.height * scale, (box.y + box.height / 2) * scale),
          }}
        />
      )}
    </View>
  );
}

/** The item on the left, what it becomes on the right. */
export function BeforeAfter(props: { project: Project; objectId: string; photo?: ItemPhoto; captions?: boolean }) {
  const { project, objectId, photo, captions } = props;
  const t = useT();
  const language = useLanguage();
  const colors = useColors();
  return (
    <View className="flex-row items-center gap-2">
      <View className="flex-1 gap-1">
        {photo ? <ItemCrop photo={photo} label={t('yourItem')} /> : <Art xml={OBJECT_ART[objectId]} />}
        {captions && <Text className="text-center text-sm text-muted">{t('yourItem')}</Text>}
      </View>
      <View className={captions ? 'mb-6' : ''}>
        <Ionicons name="arrow-forward" size={24} color={colors.primary} />
      </View>
      <View className="flex-1 gap-1">
        <Art xml={PROJECT_ART[project.id]} label={project.title[language]} />
        {captions && <Text className="text-center text-sm text-muted">{t('becomesThis')}</Text>}
      </View>
    </View>
  );
}

export function ProjectFacts({ project }: { project: Project }) {
  const t = useT();
  return (
    <Text className="text-sm text-muted">
      {t(project.level)} · {t('minutes', { n: project.minutes })} · {t('stepsN', { n: project.steps.en.length })}
    </Text>
  );
}

export function ProjectCard({ project, objectId, photo }: { project: Project; objectId?: string; photo?: ItemPhoto }) {
  const language = useLanguage();
  const navigation = useNavigation();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${project.title[language]}. ${project.summary[language]}`}
      onPress={() => navigation.navigate('Project', { projectId: project.id, objectId, photo })}
      testID={`project-${project.id}`}
      className="gap-2 rounded-2xl border border-line bg-card p-3 active:opacity-70"
    >
      <BeforeAfter project={project} objectId={objectId ?? project.objects[0]} photo={photo} />
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <Text className="text-base font-semibold text-ink">{project.title[language]}</Text>
          <ProjectFacts project={project} />
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </View>
      <Text className="text-base text-ink">{project.summary[language]}</Text>
    </Pressable>
  );
}

/** A row of ideas to swipe through. */
export function ProjectStrip({ title, projects }: { title: string; projects: Project[] }) {
  const language = useLanguage();
  const navigation = useNavigation();
  if (projects.length === 0) return null;
  return (
    <View className="gap-2">
      <Heading>{title}</Heading>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {projects.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={p.title[language]}
            onPress={() => navigation.navigate('Project', { projectId: p.id })}
            testID={`strip-${p.id}`}
            className="w-44 gap-2 rounded-2xl border border-line bg-card p-2 active:opacity-70"
          >
            <Art xml={PROJECT_ART[p.id]} />
            <Text className="px-1 text-base font-medium text-ink">{p.title[language]}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/** Everything that can be made with one object, to swipe through. Ideas for other objects of the material come last. */
export function ProjectIdeas({ objectId, photo }: { objectId: string; photo?: ItemPhoto }) {
  const t = useT();
  const { exact, related } = projectsFor(objectId);
  if (exact.length + related.length === 0) return null;
  return (
    <View className="gap-2">
      <Heading>{t('ideas')}</Heading>
      <Body muted>{t('ideasHint')}</Body>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }} testID="ideas">
        {exact.map((p) => (
          <View key={p.id} style={{ width: CARD_WIDTH }}>
            {/* "Plastic item" is not exact, so those projects also list the objects they need. */}
            <ProjectCard project={p} objectId={p.objects.includes(objectId) ? objectId : undefined} photo={photo} />
          </View>
        ))}
        {related.map((p) => (
          <View key={p.id} style={{ width: CARD_WIDTH }}>
            <ProjectCard project={p} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
