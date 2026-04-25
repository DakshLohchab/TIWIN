import { Pressable, Text, View } from "react-native";
import { Heart, MessageCircle, Radar, Shield, UserRound } from "lucide-react-native";
import { styles } from "./styles";

const tabs = [
  { id: "discover", label: "Discover", icon: Heart },
  { id: "matches", label: "Matches", icon: MessageCircle },
  { id: "random", label: "Random", icon: Radar },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "admin", label: "Admin", icon: Shield }
];

export function TabBar({ active, setActive }) {
  return (
    <View style={styles.tabBar}>
      {tabs.map(({ id, label, icon: Icon }) => {
        const selected = active === id;
        return (
          <Pressable key={id} style={[styles.tabItem, selected && styles.tabItemActive]} onPress={() => setActive(id)}>
            <Icon color={selected ? "#ff5a3d" : "#64748b"} size={18} />
            <Text style={[styles.tabText, selected && styles.tabTextActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
