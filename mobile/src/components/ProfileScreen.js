import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Camera, Save } from "lucide-react-native";
import { endpoints } from "../api/client";
import { styles } from "./styles";

export function ProfileScreen({ user, setUser }) {
  const [form, setForm] = useState({
    name: user?.name || "",
    birthDate: user?.birthDate ? user.birthDate.slice(0, 10) : "2000-01-01",
    bio: user?.bio || "",
    interests: user?.interests?.join(", ") || "music, travel, food",
    photoUrl: user?.photos?.[0]?.url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80",
    selfieUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80"
  });

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    try {
      const response = await endpoints.updateProfile({
        name: form.name,
        birthDate: form.birthDate,
        bio: form.bio,
        interests: form.interests.split(",").map((item) => item.trim()).filter(Boolean),
        photos: [{ url: form.photoUrl }]
      });
      setUser(response.user);
      Alert.alert("Profile", "Saved");
    } catch (error) {
      Alert.alert("Profile", error.message);
    }
  }

  async function verify() {
    try {
      const { verification } = await endpoints.verifySelfie(form.selfieUrl);
      setUser({ ...user, verification });
      Alert.alert("Verification", verification.status);
    } catch (error) {
      Alert.alert("Verification", error.message);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 120 }}>
      <Text style={styles.kicker}>Profile</Text>
      <Text style={styles.title}>Edit your presence</Text>
      <Image source={{ uri: form.photoUrl }} style={styles.profilePreview} />
      <Field label="Name" value={form.name} onChangeText={(value) => update("name", value)} />
      <Field label="Birth date" value={form.birthDate} onChangeText={(value) => update("birthDate", value)} />
      <Field label="Bio" value={form.bio} onChangeText={(value) => update("bio", value)} multiline />
      <Field label="Interests" value={form.interests} onChangeText={(value) => update("interests", value)} />
      <Field label="Photo URL" value={form.photoUrl} onChangeText={(value) => update("photoUrl", value)} />
      <View style={styles.controlRow}>
        <Pressable style={styles.primaryButton} onPress={save}>
          <Save color="#fff" size={18} />
          <Text style={styles.primaryButtonText}>Save</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={verify}>
          <Camera color="#101828" size={18} />
          <Text style={styles.secondaryButtonText}>Verify</Text>
        </Pressable>
      </View>
      <Text style={styles.centerNote}>Verification status: {user?.verification?.status || "unverified"}</Text>
    </ScrollView>
  );
}

function Field({ label, ...props }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: "top" }]} placeholderTextColor="#94a3b8" {...props} />
    </View>
  );
}
