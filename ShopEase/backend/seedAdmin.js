const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/User");

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected!");

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    const name = process.env.ADMIN_NAME;

    if (!email || !password || !name) {
      throw new Error("Admin environment variables are missing.");
    }

    const existingAdmin = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingAdmin) {
      console.log("Admin account already exists.");
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);

      await User.create({
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: "admin"
      });

      console.log("Admin account created successfully!");
    }

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error("Admin creation failed:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

createAdmin();