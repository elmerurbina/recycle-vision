import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import type { Detection } from '../domain/types';
import { useT } from '../store/app';
import { MATERIAL_STYLE } from './theme';

interface Props {
  uri: string;
  width: number;
  height: number;
  detections: Detection[];
  selectedId: string | null;
  nameOf: (d: Detection) => string;
  onSelect: (id: string) => void;
}

/** The photo with numbered boxes. Boxes are in photo pixels and scale with the view. */
export function DetectionImage({ uri, width, height, detections, selectedId, nameOf, onSelect }: Props) {
  const t = useT();
  const [available, setAvailable] = useState(0);
  // Tall photos are capped so the answer below stays visible.
  const scale = Math.min(available / width, 380 / height);
  return (
    <View
      className="items-center overflow-hidden rounded-2xl bg-black"
      onLayout={(e) => setAvailable(e.nativeEvent.layout.width)}
    >
      <View style={{ width: width * scale, height: height * scale }}>
        <Image
          source={{ uri }}
          style={{ width: '100%', height: '100%' }}
          accessibilityLabel={t('photoWithItems')}
        />
        {detections.map((d, i) => {
          const selected = d.id === selectedId;
          const color = d.material ? MATERIAL_STYLE[d.material].color : '#59616E';
          return (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t('itemN', { n: i + 1, name: nameOf(d), p: Math.round(d.confidence * 100) })}
              onPress={() => onSelect(d.id)}
              style={{
                position: 'absolute',
                left: d.box.x * scale,
                top: d.box.y * scale,
                width: d.box.width * scale,
                height: d.box.height * scale,
                borderWidth: selected ? 4 : 2,
                borderColor: selected ? '#FFFFFF' : color,
                borderStyle: d.level === 'high' ? 'solid' : 'dashed',
              }}
            >
              <Text
                className="self-start px-2 text-sm font-bold text-white"
                style={{ backgroundColor: color }}
                numberOfLines={1}
              >
                {i + 1}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
