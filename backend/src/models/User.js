import mongoose from "mongoose";

const { Schema } = mongoose;

const pointSchema = new Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], default: [0, 0] }
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    phone: { type: String, trim: true, unique: true, sparse: true },
    googleId: { type: String, unique: true, sparse: true },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    status: { type: String, enum: ["active", "suspended", "banned"], default: "active" },
    name: { type: String, trim: true, maxlength: 80 },
    birthDate: { type: Date },
    bio: { type: String, maxlength: 500, default: "" },
    interests: [{ type: String, trim: true, maxlength: 40 }],
    photos: [
      {
        url: { type: String, required: true },
        moderationStatus: {
          type: String,
          enum: ["pending", "approved", "rejected"],
          default: "pending"
        }
      }
    ],
    location: pointSchema,
    verification: {
      selfieUrl: String,
      status: {
        type: String,
        enum: ["unverified", "pending", "verified", "rejected"],
        default: "unverified"
      },
      score: { type: Number, min: 0, max: 1, default: 0 }
    },
    privacy: {
      visibility: { type: String, enum: ["everyone", "matches", "hidden"], default: "everyone" },
      showDistance: { type: Boolean, default: true },
      showAge: { type: Boolean, default: true }
    },
    matchPreferences: {
      minAge: { type: Number, default: 18 },
      maxAge: { type: Number, default: 45 },
      radiusKm: { type: Number, default: 50 },
      interestedIn: [{ type: String, enum: ["women", "men", "nonbinary", "everyone"] }]
    },
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    firebaseDeviceTokens: [{ type: String }],
    lastActiveAt: { type: Date, default: Date.now }
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

userSchema.index({ location: "2dsphere" });
userSchema.index({ interests: 1 });
userSchema.index({ status: 1, "privacy.visibility": 1 });

userSchema.virtual("age").get(function getAge() {
  if (!this.birthDate) return null;
  const today = new Date();
  let age = today.getFullYear() - this.birthDate.getFullYear();
  const monthDelta = today.getMonth() - this.birthDate.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < this.birthDate.getDate())) {
    age -= 1;
  }
  return age;
});

userSchema.methods.safeProfile = function safeProfile() {
  const user = this.toObject({ virtuals: true });
  delete user.passwordHash;
  delete user.firebaseDeviceTokens;
  return user;
};

export const User = mongoose.model("User", userSchema);
