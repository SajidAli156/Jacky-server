import mongoose from "mongoose";
import validator from "validator";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please enter name"],
      minLength: [3, "Name must contain atleast 3 characters"],
      validate:[validator.isAlphanumeric, "Do not use Special Characters"],
    },
    gender: {
      type: String,
      required: true,
      enum: ["Male", "Female", "Others"],
    },
    avatar: {
      public_id: String,
      url: String,
    },
    phone: {
      type: String,
      required: [true, "Enter Phone Number"],
      minLength: [10, "Phone Number must be 10 digit"],
    },
    email: {
      type: String,
      validate:[validator.isEmail, "Enter a vaid email"],
      unique:true,
      required: true,
    },
    password: {
      type: String,
      minLength: [8, "Password must be atleast 8 characters"],
      select: false, 
    },
    token: {
      type: String,
    },
    role: {
      type: String,
      enum: ["Admin", "User", "Instructor", "Doctor"],
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  { timestamps: true }
);


const user = mongoose.model("User", userSchema);
export default user;
