import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { activityRepo, defaultPreferences } from '../src/db/repositories';
import type { Detection } from '../src/domain/types';
import { ResultScreen } from '../src/screens/ResultScreen';
import { useApp } from '../src/store/app';
import { openTestDb } from './helpers/testDb';

// The library ships its own mock with fixed insets.
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

let mockParams: unknown;
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ params: mockParams }),
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-id' }));
jest.mock('../src/services/files', () => ({ discardPhoto: jest.fn() }));
jest.mock('../src/services/notifications', () => ({ applyNotificationPlan: jest.fn(async () => undefined) }));

const detection = (change: Partial<Detection>): Detection => ({
  id: '0',
  objectClass: 'plastic_item',
  material: 'PLASTIC',
  mapping: 'identified',
  confidence: 0.92,
  level: 'high',
  box: { x: 10, y: 10, width: 50, height: 50 },
  ...change,
});

async function open(detections: Detection[] | null) {
  const { db } = await openTestDb();
  useApp.setState({ db, preferences: defaultPreferences('en'), revision: 0, message: null });
  mockParams = detections && {
    uri: 'file:///cache/photo.jpg',
    scan: { detections, width: 100, height: 100, brightness: 0.5, durationMs: 1 },
  };
  await render(<ResultScreen />);
  return db;
}

const isDisabled = () => screen.getByTestId('confirm').props.accessibilityState?.disabled;

it('shows a confident result with its guidance and saves it', async () => {
  const db = await open([detection({})]);
  expect(screen.getByTestId('object-name')).toHaveTextContent('Plastic item');
  expect(screen.getByTestId('confidence')).toHaveTextContent('Model confidence: 92%');
  expect(await screen.findByTestId('recyclability')).toHaveTextContent('Recyclable under conditions');

  await fireEvent.press(screen.getByTestId('confirm'));
  expect(await screen.findByTestId('saved')).toBeTruthy();
  expect(await activityRepo.list(db)).toMatchObject([{ materialCategory: 'PLASTIC', correctedCategory: null }]);
});

it('suggests projects for the item and passes its photo on', async () => {
  const bottle = detection({});
  await open([bottle]);
  await fireEvent.press(screen.getByTestId('object-plastic_bottle'));
  await fireEvent.press(screen.getByTestId('project-bottle_planter'));
  expect(mockNavigate).toHaveBeenCalledWith('Project', {
    projectId: 'bottle_planter',
    objectId: 'plastic_bottle',
    photo: { uri: 'file:///cache/photo.jpg', width: 100, height: 100, box: bottle.box },
  });
  // Made from bags, not from this bottle, so it does not claim the photo.
  await fireEvent.press(screen.getByTestId('project-bag_rope'));
  expect(mockNavigate).toHaveBeenLastCalledWith('Project', { projectId: 'bag_rope', objectId: undefined, photo: undefined });
});

it('warns about an uncertain result', async () => {
  await open([detection({ confidence: 0.7, level: 'uncertain' })]);
  expect(screen.getByText(/the model is not certain/)).toBeTruthy();
});

it('does not offer a low-confidence guess as the answer', async () => {
  const db = await open([detection({ confidence: 0.4, level: 'low' })]);
  expect(screen.queryByTestId('object-name')).toBeNull();
  expect(isDisabled()).toBe(true);

  await fireEvent.press(screen.getByTestId('material-GLASS'));
  await waitFor(() => expect(isDisabled()).toBe(false));
  await fireEvent.press(screen.getByTestId('confirm'));
  await screen.findByTestId('saved');
  expect(await activityRepo.list(db)).toMatchObject([{ materialCategory: 'PLASTIC', correctedCategory: 'GLASS' }]);
});

it('handles a photo without recognizable objects', async () => {
  await open([]);
  expect(screen.getByText('No item recognized')).toBeTruthy();
  expect(isDisabled()).toBe(true);
});

it('works without a photo, by hand', async () => {
  const db = await open(null);
  await fireEvent.press(screen.getByTestId('material-METAL'));
  await fireEvent.press(screen.getByTestId('object-aluminum_can'));
  await fireEvent.press(screen.getByTestId('confirm'));
  await screen.findByTestId('saved');
  expect(await activityRepo.list(db)).toMatchObject([{ objectClass: 'aluminum_can', confidence: null }]);
});

it('explains where a battery goes, without asking for its material', async () => {
  await open([detection({ objectClass: 'battery', material: null, mapping: 'unsupported' })]);
  expect(screen.getByTestId('special')).toHaveTextContent(/collection point/);
  expect(screen.queryByTestId('confirm')).toBeNull();

  // A wrong answer can still be corrected.
  await fireEvent.press(screen.getByTestId('correct'));
  await fireEvent.press(screen.getByTestId('material-METAL'));
  expect(screen.getByTestId('confirm')).toBeTruthy();
});

it('never suggests making something from a spray can', async () => {
  await open([detection({ objectClass: 'aerosol', material: 'METAL' })]);
  expect(screen.queryByTestId('ideas')).toBeNull();
});
