import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import User from "../src/models/User";

// Load environment variables
dotenv.config({ path: path.join(__dirname, "../.env") });

async function createAdmin() {
  try {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB.");

    const adminUser = {
      fullname: process.env.ADMIN_FULLNAME,
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: "admin",
    };

    if (!adminUser.fullname || !adminUser.email || !adminUser.password) {
      throw new Error("ADMIN_FULLNAME, ADMIN_EMAIL, and ADMIN_PASSWORD are required in .env");
    }

    const existingAdmin = await User.findOne({ email: adminUser.email });
    if (existingAdmin) {
      console.log(`User ${adminUser.email} already exists. Updating role to admin...`);
      existingAdmin.role = "admin";
      await existingAdmin.save();
      console.log("Updated existing user to admin.");
    } else {
      const admin = await User.create(adminUser);
      console.log("Successfully created admin user:", admin.email);
    }

    process.exit(0);
  } catch (error) {
    console.error("Error creating admin:", error);
    process.exit(1);
  }
}

createAdmin();
