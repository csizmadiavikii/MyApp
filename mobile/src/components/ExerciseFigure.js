import React from 'react';
import { StyleSheet, View } from 'react-native';

export const GYM = {
  background: '#141018',
  floor: '#1E1820',
  neon: '#FF2DAA',
  body: '#EDE3EA',
  farSide: '#8E8394',
  gear: '#2B2630',
};

const HEAD_RADIUS = 6.5;
const PLATE_RADIUS = 7;
const DUMBBELL_RADIUS = 3.6;
const GEAR_EDGE = 1.2;
const BENCH_TOP = 4;
const BENCH_LEG = 2.5;
const NEON_STRIP = 1.4;
const NEON_FLOOR = 0.8;

function Segment({ from, to, scale, width, color }) {
  const [x1, y1] = [from[0] * scale, from[1] * scale];
  const [x2, y2] = [to[0] * scale, to[1] * scale];
  const thickness = width * scale;

  const length = Math.hypot(x2 - x1, y2 - y1) + thickness;
  return (
    <View
      style={[
        styles.shape,
        {
          left: (x1 + x2) / 2 - length / 2,
          top: (y1 + y2) / 2 - thickness / 2,
          width: length,
          height: thickness,
          borderRadius: thickness / 2,
          backgroundColor: color,
          transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
        },
      ]}
    />
  );
}

function Disc({ at, radius, scale, color, edge }) {
  const size = radius * 2 * scale;
  return (
    <View
      style={[
        styles.shape,
        {
          left: at[0] * scale - size / 2,
          top: at[1] * scale - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        edge && { borderWidth: GEAR_EDGE * scale, borderColor: edge },
      ]}
    />
  );
}

function Limb({ limb, scale, color }) {
  return limb.points.slice(1).map((point, index) => (
    <Segment
      key={index}
      from={limb.points[index]}
      to={point}
      scale={scale}
      width={limb.widths[index]}
      color={color}
    />
  ));
}

export default function ExerciseFigure({ pose, size, accessibilityLabel }) {
  const scale = size / 100;
  const { bench, floor } = pose;

  return (
    <View
      style={[styles.panel, { width: size, height: size }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.shape, styles.floor, { top: floor * scale, height: (100 - floor) * scale, width: size }]} />
      <Segment from={[88, 6]} to={[88, floor - 4]} scale={scale} width={NEON_STRIP} color={GYM.neon} />
      <Segment from={[0, floor]} to={[100, floor]} scale={scale} width={NEON_FLOOR} color={GYM.neon} />
      {bench && (
        <>
          <Segment from={[bench.x1, bench.y]} to={[bench.x2, bench.y]} scale={scale} width={BENCH_TOP} color={GYM.gear} />
          <Segment from={[bench.x1 + 5, bench.y]} to={[bench.x1 + 5, floor]} scale={scale} width={BENCH_LEG} color={GYM.gear} />
          <Segment from={[bench.x2 - 5, bench.y]} to={[bench.x2 - 5, floor]} scale={scale} width={BENCH_LEG} color={GYM.gear} />
        </>
      )}
      {(pose.backLimbs || []).map((limb, index) => (
        <Limb key={`back${index}`} limb={limb} scale={scale} color={GYM.farSide} />
      ))}
      {pose.limbs.map((limb, index) => (
        <Limb key={`limb${index}`} limb={limb} scale={scale} color={GYM.body} />
      ))}
      <Disc at={pose.head} radius={HEAD_RADIUS} scale={scale} color={GYM.body} />
      {pose.barbell && <Disc at={pose.barbell} radius={PLATE_RADIUS} scale={scale} color={GYM.gear} edge={GYM.neon} />}
      {(pose.dumbbells || []).map((at, index) => (
        <Disc key={`dumbbell${index}`} at={at} radius={DUMBBELL_RADIUS} scale={scale} color={GYM.gear} edge={GYM.neon} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: GYM.background,
    borderRadius: 12,
    overflow: 'hidden',
  },

  shape: {
    position: 'absolute',
  },
  floor: {
    left: 0,
    backgroundColor: GYM.floor,
  },
});
