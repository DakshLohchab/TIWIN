export const demoProfiles = [
  {
    _id: "665f11111111111111111111",
    name: "Maya",
    age: 24,
    bio: "Coffee after sunset and indie films.",
    interests: ["coffee", "cinema", "design"],
    photos: [{ url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80" }]
  },
  {
    _id: "665f22222222222222222222",
    name: "Aarav",
    age: 27,
    bio: "Tiny apps, guitar, and weekend food trails.",
    interests: ["music", "travel", "food"],
    photos: [{ url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80" }]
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
    ]
  }
];
