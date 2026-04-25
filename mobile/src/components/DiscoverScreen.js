import { useEffect, useRef, useState } from "react";
import { Alert, Animated, Image, PanResponder, Pressable, Text, View } from "react-native";
import { Heart, RotateCcw, ShieldCheck, X } from "lucide-react-native";
import { endpoints } from "../api/client";
import { demoProfiles } from "./demoData";
import { styles } from "./styles";

export function DiscoverScreen() {
  const [profiles, setProfiles] = useState([]);
  const position = useRef(new Animated.ValueXY()).current;
  const active = profiles[0];

  useEffect(() => {
    endpoints.discover().then(({ profiles: loaded }) => setProfiles(loaded.length ? loaded : demoProfiles)).catch(() => setProfiles(demoProfiles));
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event([null, { dx: position.x, dy: position.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dx > 120) return swipe("right");
        if (gesture.dx < -120) return swipe("left");
        Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
      }
    })
  ).current;

  function swipe(direction) {
    if (!active) return;
    Animated.timing(position, {
      toValue: { x: direction === "right" ? 500 : -500, y: 0 },
      duration: 190,
      useNativeDriver: true
    }).start(async () => {
      position.setValue({ x: 0, y: 0 });
      setProfiles((current) => current.slice(1));
      try {
        const result = await endpoints.swipe(active._id, direction);
        if (result.isMatch) Alert.alert("Match", `You matched with ${active.name}`);
      } catch {
        if (direction === "right") Alert.alert("Demo", `${active.name} liked locally`);
      }
    });
  }

  const rotate = position.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ["-12deg", "0deg", "12deg"]
  });

  return (
    <View style={styles.screen}>
      <Text style={styles.kicker}>Discover</Text>
      <Text style={styles.title}>Swipe with intent</Text>
      <View style={styles.deck}>
        {active ? (
          <Animated.View style={[styles.profileCard, { transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }] }]} {...panResponder.panHandlers}>
            <Image source={{ uri: active.photos?.[0]?.url }} style={styles.profileImage} />
            <View style={styles.profileOverlay}>
              <View style={styles.row}>
                <Text style={styles.profileName}>
                  {active.name}, {active.age || "?"}
                </Text>
                <ShieldCheck color="#19a7a5" size={22} />
              </View>
              <Text style={styles.profileBio}>{active.bio}</Text>
              <View style={styles.tags}>
                {active.interests?.map((interest) => (
                  <Text key={interest} style={styles.tag}>
                    {interest}
                  </Text>
                ))}
              </View>
            </View>
          </Animated.View>
        ) : (
          <View style={styles.emptyDeck}>
            <Heart color="#ff5a3d" size={42} />
            <Text style={styles.emptyTitle}>Fresh profiles soon</Text>
            <Pressable style={styles.secondaryButton} onPress={() => setProfiles(demoProfiles)}>
              <RotateCcw color="#101828" size={18} />
              <Text style={styles.secondaryButtonText}>Replay deck</Text>
            </Pressable>
          </View>
        )}
      </View>
      <View style={styles.actions}>
        <Pressable style={[styles.roundAction, styles.darkAction]} onPress={() => swipe("left")}>
          <X color="#fff" size={32} />
        </Pressable>
        <Pressable style={[styles.roundAction, styles.likeAction]} onPress={() => swipe("right")}>
          <Heart color="#fff" fill="#fff" size={32} />
        </Pressable>
      </View>
    </View>
  );
}
