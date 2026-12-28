import { ScrollView, StyleSheet, Text, View } from "react-native";
import { splitByFolds, useWindowLayout, type Rect } from "react-native-foldable-layout";

function at({ x, y, width, height }: Rect) {
  return { left: x, top: y, width: Math.max(width, 1), height: Math.max(height, 1) };
}

export default function App() {
  const snapshot = useWindowLayout();
  const { width, height, folds, occlusions } = snapshot;
  const areas = splitByFolds({ x: 0, y: 0, width, height }, folds);

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {areas.map((area, index) => (
          <View key={index} style={[styles.rect, styles.area, at(area)]} />
        ))}
        {folds.map((fold, index) => (
          <View key={index} style={[styles.rect, styles.fold, at(fold.bounds)]} />
        ))}
        {occlusions.map((rect, index) => (
          <View key={index} style={[styles.rect, styles.occlusion, at(rect)]} />
        ))}
      </View>
      <ScrollView style={styles.panel} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          Window layout
        </Text>
        <Text style={styles.text}>Blue areas · orange folds · red occlusions</Text>
        <Text style={styles.snapshot} selectable testID="window-layout-snapshot">
          {JSON.stringify(snapshot, null, 2)}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "flex-end", backgroundColor: "#e8f0fa" },
  rect: { position: "absolute" },
  area: { borderWidth: 1, borderColor: "#28548a", backgroundColor: "#c2dcfa" },
  fold: { backgroundColor: "#9d4200" },
  occlusion: { backgroundColor: "#a00032" },
  panel: {
    maxHeight: "50%",
    flexGrow: 0,
    margin: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  content: { padding: 16 },
  title: { fontSize: 20, fontWeight: "600", color: "#1b2734" },
  text: { marginVertical: 8, color: "#1b2734" },
  snapshot: { fontVariant: ["tabular-nums"], color: "#1b2734" },
});
