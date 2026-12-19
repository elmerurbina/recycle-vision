import { fireEvent, render, screen } from '@testing-library/react-native';

import { PROJECTS } from '../src/content';
import { defaultPreferences } from '../src/db/repositories';
import { ProjectScreen } from '../src/screens/ProjectScreen';
import { useApp } from '../src/store/app';

jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

let mockParams: unknown;
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn(), goBack: mockGoBack }),
  useRoute: () => ({ params: mockParams }),
}));
jest.mock('../src/services/files', () => ({ discardPhoto: jest.fn() }));
jest.mock('../src/services/notifications', () => ({ applyNotificationPlan: jest.fn(async () => undefined) }));

it('leads through every step and back', async () => {
  useApp.setState({ preferences: defaultPreferences('es') });
  const project = PROJECTS.find((p) => p.id === 'bottle_planter')!;
  mockParams = { projectId: project.id };
  await render(<ProjectScreen />);
  expect(screen.getByText(project.need.es[0])).toBeTruthy();
  expect(screen.getByText(project.safety.es[0])).toBeTruthy();

  await fireEvent.press(screen.getByTestId('start-building'));
  for (const [i, text] of project.steps.es.entries()) {
    expect(screen.getByTestId('step-number')).toHaveTextContent(`Paso ${i + 1} de ${project.steps.es.length}`);
    expect(screen.getByTestId('step-text')).toHaveTextContent(text);
    await fireEvent.press(screen.getByTestId('next-step'));
  }
  expect(screen.getByTestId('finished')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('close-project'));
  expect(mockGoBack).toHaveBeenCalled();
});

it('goes back from the first step to the overview', async () => {
  mockParams = { projectId: 'phone_stand' };
  await render(<ProjectScreen />);
  await fireEvent.press(screen.getByTestId('start-building'));
  await fireEvent.press(screen.getByTestId('previous-step'));
  expect(screen.getByTestId('start-building')).toBeTruthy();
});
