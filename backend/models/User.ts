
import mongoose, { Schema, Document } from "mongoose";

// 1. User interface
export interface IUser extends Document {
  name: string;
  email: string;
  dept: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

// 2. Mongoose schema
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    dept: {
      type: String,
      required: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// 3. Create User model
const User =
  mongoose.models.User ||
  mongoose.model<IUser>("User", userSchema);

// 4. Export model
export default User;
