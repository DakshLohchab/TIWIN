export const demoProfiles = [
  {
    _id: "665f11111111111111111111",
    name: "Maya",
    age: 24,
    bio: "Coffee after sunset, long walks, and indie films with questionable endings.",
    interests: ["coffee", "cinema", "design", "hiking"],
    compatibilityScore: 3,
    verification: { status: "verified" },
    photos: [{ url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80" }]
  },
  {
    _id: "665f22222222222222222222",
    name: "Aarav",
    age: 27,
    bio: "Building tiny apps, playing five chords badly, and looking for someone kind.",
    interests: ["music", "startups", "travel", "food"],
    compatibilityScore: 2,
    verification: { status: "verified" },
    photos: [{ url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80" }]
  },
  {
    _id: "665f33333333333333333333",
    name: "Nia",
    age: 23,
    bio: "Weekend baker, city cyclist, and firm believer in voice notes.",
    interests: ["baking", "cycling", "books", "jazz"],
    compatibilityScore: 4,
    verification: { status: "pending" },
    photos: [{ url: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80" }]
  }
];

export const demoMatches = [
  {
    _id: "775f11111111111111111111",
    participants: [
      { _id: "self", name: "You" },
      {
        _id: "665f11111111111111111111",
        name: "Maya",
        photos: [{ url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80" }]
      }
    ],
    matchedAt: new Date().toISOString()
  }
];
