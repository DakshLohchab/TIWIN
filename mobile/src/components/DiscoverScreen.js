import { useEffect, useRef, useState } from "react";
import { Alert, Animated, Image, PanResponder, Pressable, Text, View } from "react-native";
import { Heart, RotateCcw, ShieldCheck, X, Info } from "lucide-react-native";
import { endpoints } from "../api/client";
import { demoProfiles } from "./demoData";
import { styles } from "./styles";

export function DiscoverScreen() {
  const [profiles, setProfiles] = useState([]);
  const [showDetail, setShowDetail] = useState(false);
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
        if (gesture.dx > 150) return swipe("right");
        if (gesture.dx < -150) return swipe("left");
        Animated.spring(position, { toValue: { x: 0, y: 0 }, friction: 5, useNativeDriver: true }).start();
      }
    })
  ).current;

  function swipe(direction) {
    if (!active) return;
    Animated.timing(position, {
      toValue: { x: direction === "right" ? 500 : -500, y: 0 },
      duration: 250,
      useNativeDriver: true
    }).start(async () => {
      position.setValue({ x: 0, y: 0 });
      setProfiles((current) => current.slice(1));
      setShowDetail(false);
      try {
        const result = await endpoints.swipe(active._id, direction);
        if (result.isMatch) Alert.alert("It's a Match!", `You and ${active.name} liked each other.`);
      } catch {
        if (direction === "right") Alert.alert("Demo Mode", `Liked ${active.name}`);
      }
    });
  }

  const rotate = position.x.interpolate({
    inputRange: [-250, 0, 250],
    outputRange: ["-25deg", "0deg", "25deg"]
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [50, 150],
    outputRange: [0, 1],
    extrapolate: "clamp"
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-150, -50],
    outputRange: [1, 0],
    extrapolate: "clamp"
  });

  return (
    <View style={styles.screen}>
      <Text style={styles.kicker}>Discover</Text>
      <Text style={styles.title}>Swipe with intent</Text>
      <View style={styles.deck}>
        {profiles.slice(0, 2).reverse().map((profile, index) => {
          const isTop = index === 1 || profiles.length === 1;
          if (!isTop) {
            return (
              <View key={profile._id} style={[styles.profileCard, { position: "absolute", transform: [{ scale: 0.95 }, { translateY: 10 }] }]}>
                <Image source={{ uri: profile.photos?.[0]?.url }} style={styles.profileImage} />
              </View>
            );
          }
          return (
            <Animated.View 
              key={profile._id} 
              style={[styles.profileCard, { transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }] }]} 
              {...panResponder.panHandlers}
            >
              <Image source={{ uri: profile.photos?.[0]?.url }} style={styles.profileImage} />
              
              <Animated.View style={[styles.likeStamp, { opacity: likeOpacity }]}>
                <Text style={styles.likeText}>LIKE</Text>
              </Animated.View>
              
              <Animated.View style={[styles.nopeStamp, { opacity: nopeOpacity }]}>
                <Text style={styles.nopeText}>NOPE</Text>
              </Animated.View>

              <View style={styles.profileOverlay}>
                <View style={styles.row}>
                  <Text style={styles.profileName}>
                    {profile.name}, {profile.age || "?"}
                  </Text>
                  {profile.verification?.status === "verified" && <ShieldCheck color="#19a7a5" size={22} />}
                </View>
                <Text style={styles.profileBio} numberOfLines={showDetail ? undefined : 2}>
                  {profile.bio}
                </Text>
                <View style={styles.tags}>
                  {profile.interests?.slice(0, showDetail ? 10 : 3).map((interest) => (
                    <Text key={interest} style={styles.tag}>
                      {interest}
                    </Text>
                  ))}
                  {!showDetail && profile.interests?.length > 3 && (
                    <Text style={[styles.tag, { backgroundColor: "transparent" }]}>
                      +{profile.interests.length - 3}
                    </Text>
                  )}
                </View>
              </View>

              <Pressable style={styles.detailToggle} onPress={() => setShowDetail(!showDetail)}>
                <Info color="#fff" size={20} />
              </Pressable>
            </Animated.View>
          );
        })}

        {profiles.length === 0 && (
          <View style={styles.emptyDeck}>
            <View style={{ backgroundColor: "#fff1ed", padding: 25, borderRadius: 30, marginBottom: 15 }}>
              <Heart color="#ff5a3d" size={48} fill="#ff5a3d" />
            </View>
            <Text style={styles.emptyTitle}>Out of profiles</Text>
            <Text style={{ color: "#64748b", textAlign: "center", marginBottom: 25, paddingHorizontal: 40 }}>
              Adjust your filters or expand your discovery radius.
            </Text>
            <Pressable style={styles.primaryButton} onPress={() => setProfiles(demoProfiles)}>
              <RotateCcw color="#fff" size={20} />
              <Text style={styles.primaryButtonText}>Reset Deck</Text>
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
