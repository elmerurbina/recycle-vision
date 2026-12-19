import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { findObject, PROJECTS } from '../content';
import { PROJECT_ART, STEP_ART } from '../content/art';
import type { RootParams } from '../navigation/types';
import { useLanguage, useT } from '../store/app';
import { Body, Button, Card, Heading, List, ProgressBar, Row, Screen } from '../ui/components';
import { Art, BeforeAfter, ProjectFacts } from '../ui/projects';

/** A project: first the overview, then one step at a time, then the finished product. */
export function ProjectScreen() {
  const t = useT();
  const language = useLanguage();
  const navigation = useNavigation();
  const { projectId, objectId, photo } = useRoute<RouteProp<RootParams, 'Project'>>().params;
  const project = PROJECTS.find((p) => p.id === projectId)!;
  const steps = project.steps[language];
  /** null is the overview; steps.length is the finished product. */
  const [step, setStep] = useState<number | null>(null);

  const title = (
    <Text accessibilityRole="header" className="text-2xl font-bold text-ink">
      {project.title[language]}
    </Text>
  );

  if (step === null) {
    return (
      <Screen key="overview">
        {title}
        <BeforeAfter project={project} objectId={objectId ?? project.objects[0]} photo={photo} captions />
        <Body>{project.summary[language]}</Body>
        <ProjectFacts project={project} />
        <Button icon="hammer" label={t('startBuilding')} onPress={() => setStep(0)} testID="start-building" />
        <Card>
          <List title={t('youNeed')} lines={project.need[language]} icon="square-outline" />
        </Card>
        <Card>
          <List title={t('safety')} lines={project.safety[language]} icon="warning" tone="warn" />
        </Card>
        {!objectId && (
          <Card>
            <Heading>{t('worksWith')}</Heading>
            {project.objects.map((id) => (
              <Row
                key={id}
                title={findObject(id)!.name[language]}
                onPress={() => navigation.navigate('Object', { objectId: id })}
              />
            ))}
          </Card>
        )}
        <Text className="text-sm text-muted">{t('drawingNote')}</Text>
      </Screen>
    );
  }

  if (step === steps.length) {
    return (
      <Screen key="finished">
        <Art xml={PROJECT_ART[project.id]} label={project.title[language]} />
        <Text accessibilityRole="header" className="text-2xl font-bold text-ink" testID="finished">
          {t('finished')}
        </Text>
        <Body>{t('finishedText')}</Body>
        <Button icon="checkmark" label={t('close')} onPress={() => navigation.goBack()} testID="close-project" />
        <Button kind="secondary" icon="refresh" label={t('startAgain')} onPress={() => setStep(0)} />
      </Screen>
    );
  }

  return (
    // The key makes every step start at the top.
    <Screen key={step}>
      {title}
      <View className="gap-2">
        <Text accessibilityLiveRegion="polite" className="text-base font-semibold text-primary" testID="step-number">
          {t('stepOf', { a: step + 1, b: steps.length })}
        </Text>
        <ProgressBar value={step + 1} max={steps.length} />
      </View>
      <Art xml={STEP_ART[project.id][step]} label={steps[step]} />
      <Text className="text-lg leading-7 text-ink" testID="step-text">
        {steps[step]}
      </Text>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Button
            kind="secondary"
            icon="arrow-back"
            label={t('previousStep')}
            onPress={() => setStep(step === 0 ? null : step - 1)}
            testID="previous-step"
          />
        </View>
        <View className="flex-1">
          <Button
            icon={step === steps.length - 1 ? 'checkmark' : 'arrow-forward'}
            label={t(step === steps.length - 1 ? 'finish' : 'nextStep')}
            onPress={() => setStep(step + 1)}
            testID="next-step"
          />
        </View>
      </View>
      {step === 0 && <List title={t('safety')} lines={project.safety[language]} icon="warning" tone="warn" />}
    </Screen>
  );
}
