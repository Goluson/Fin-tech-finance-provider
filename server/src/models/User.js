import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: [true, "Company name is required."], trim: true, maxlength: 255 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    // Role is only ever set on the server (signup = SUPPLIER, admin = seed script).
    role: { type: String, enum: ["SUPPLIER", "ADMIN"], default: "SUPPLIER" },
  },
  { timestamps: true }
);

userSchema.set("toJSON", {
  transform: (_doc, ret) => ({
    id: ret._id,
    email: ret.email,
    companyName: ret.companyName,
    role: ret.role,
    createdAt: ret.createdAt,
  }),
});

export default mongoose.model("User", userSchema);
