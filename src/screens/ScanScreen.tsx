import { useIsFocused, useNavigation } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { detect, loadModel } from '../cv/detector';
import { errorCode, guarded, type ErrorCode } from '../domain/errors';
import { discardPhoto } from '../services/files';
import { useApp, useT } from '../store/app';
import { Body, Button, Card, Heading, Loading, Screen } from '../ui/components';

export function ScanScreen() {
  const t = useT();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const notify = useApp((s) => s.notify);
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [photo, setPhoto] = useState<{ uri: string; from: 'camera' | 'gallery' } | null>(null);
  const [busy, setBusy] = useState<'capture' | 'analyze' | null>(null);

  // Warm up while the user is aiming. A failure is reported when they press Identify.
  useEffect(() => {
    loadModel().catch(() => undefined);
  }, []);

  // Android may close the app while the picker is open; this recovers the choice.
  useEffect(() => {
    void ImagePicker.getPendingResultAsync().then((r) => {
      if (r && 'assets' in r && r.assets?.[0]) setPhoto({ uri: r.assets[0].uri, from: 'gallery' });
    });
  }, []);

  const showError = (e: unknown, fallback: ErrorCode) => notify(t(errorCode(e, fallback)));

  function showPhoto(next: typeof photo) {
    if (photo) discardPhoto(photo.uri);
    setPhoto(next);
  }

  async function capture() {
    if (!camera.current || busy) return;
    setBusy('capture');
    try {
      const picture = await guarded('camera_failed', () =>
        camera.current!.takePictureAsync({ quality: 0.85, shutterSound: false }),
      );
      showPhoto({ uri: picture.uri, from: 'camera' });
    } catch (e) {
      showError(e, 'camera_failed');
    } finally {
      setBusy(null);
    }
  }

  async function pick() {
    try {
      const result = await guarded('gallery_failed', () =>
        ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }),
      );
      if (!result.canceled) showPhoto({ uri: result.assets[0].uri, from: 'gallery' });
    } catch (e) {
      showError(e, 'gallery_failed');
    }
  }

  async function analyze() {
    if (!photo || busy) return;
    setBusy('analyze');
    try {
      const scan = await detect(photo.uri);
      setPhoto(null); // the result screen owns the file now and deletes it
      navigation.navigate('Result', { uri: photo.uri, scan });
    } catch (e) {
      showError(e, 'inference_failed');
    } finally {
      setBusy(null);
    }
  }

  const byHand = (
    <Button
      kind="secondary"
      icon="list"
      label={t('chooseByHand')}
      onPress={() => navigation.navigate('Result')}
      testID="by-hand"
    />
  );

  if (photo) {
    return (
      <View className="flex-1 bg-bg">
        <Image
          source={{ uri: photo.uri }}
          resizeMode="contain"
          accessibilityLabel={t('preview')}
          className="flex-1 bg-black"
        />
        <View className="gap-3 p-4">
          {busy === 'analyze' ? (
            <Loading label={t('analyzing')} />
          ) : (
            <>
              <Button label={t('analyze')} icon="search" onPress={() => void analyze()} testID="analyze" />
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Button kind="secondary" icon="camera" label={t('retake')} onPress={() => showPhoto(null)} />
                </View>
                <View className="flex-1">
                  <Button kind="secondary" icon="images" label={t('replace')} onPress={() => void pick()} />
                </View>
              </View>
            </>
          )}
        </View>
      </View>
    );
  }

  if (!permission) return <Loading />;

  if (!permission.granted) {
    return (
      <Screen>
        <Card>
          <Heading>{t('cameraTitle')}</Heading>
          <Body>{t(permission.canAskAgain ? 'cameraWhy' : 'cameraDenied')}</Body>
          {permission.canAskAgain ? (
            <Button icon="camera" label={t('allowCamera')} onPress={() => void requestPermission()} testID="allow-camera" />
          ) : (
            <Button icon="settings" label={t('openSettings')} onPress={() => void Linking.openSettings()} />
          )}
          <Button kind="secondary" icon="images" label={t('gallery')} onPress={() => void pick()} testID="gallery" />
          {byHand}
        </Card>
      </Screen>
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <View className="flex-1 bg-black">
        {focused && (
          <CameraView
            ref={camera}
            style={{ flex: 1 }}
            facing="back"
            enableTorch={torch}
            onCameraReady={() => setReady(true)}
            onMountError={() => notify(t('camera_failed'))}
          />
        )}
        <View className="absolute left-4 right-4 top-4 rounded-xl bg-black/70 p-3">
          <Text className="text-center text-base text-white">{t('tips')}</Text>
        </View>
      </View>
      <View className="gap-3 p-4">
        <View className="flex-row items-center justify-around">
          <RoundButton icon="images" label={t('gallery')} onPress={() => void pick()} testID="gallery" />
          <RoundButton
            large
            icon="camera"
            label={t('capture')}
            disabled={!ready || busy !== null}
            onPress={() => void capture()}
            testID="capture"
          />
          <RoundButton
            icon={torch ? 'flash' : 'flash-off'}
            label={t(torch ? 'torchOff' : 'torchOn')}
            onPress={() => setTorch(!torch)}
          />
        </View>
        {byHand}
      </View>
    </View>
  );
}

function RoundButton(props: {
  icon: 'images' | 'camera' | 'flash' | 'flash-off';
  label: string;
  onPress: () => void;
  large?: boolean;
  disabled?: boolean;
  testID?: string;
}) {
  const size = props.large ? 76 : 56;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: !!props.disabled }}
      disabled={props.disabled}
      onPress={props.onPress}
      testID={props.testID}
      className={`items-center justify-center rounded-full active:opacity-70 ${props.disabled ? 'opacity-40' : ''}`}
      style={{ width: size, height: size, backgroundColor: props.large ? '#1B7A3D' : '#37473B' }}
    >
      <Ionicons name={props.icon} size={props.large ? 34 : 24} color="#FFFFFF" />
    </Pressable>
  );
}
