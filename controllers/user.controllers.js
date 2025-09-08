import User from "../models/user.models.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import asyncErrorHandler from "../utils/asyncErrorHandler.js";
import ErrorHandler from "../utils/errorMiddleware.js";
import cloudinary from 'cloudinary'
import { rClient } from "../redis/redisClient.js";

function validatePhoneNumber(phone) {
    // validating phone number using regex
    const phoneRegex = /^(\+91[\-\s]?)?[0]?[6789]\d{9}$/;
    return phoneRegex.test(phone); // for Indian Numbers
  }



// forgot Password
// export const forgotPassword = asyncErrorHandler(async (req, res, next) => {

//     const user = await User.findOne({ email: req.body.email, accountVerified: true, });
//     if (!user ) {
//         return next(new ErrorHandler("Email not registered", 404));
//     }
  
//     const resetToken = crypto.randomBytes(20).toString("hex");
//     user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");

//     user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
//     await user.save({ validateBeforeSave: false });
//     const resetPasswordUrl = `${process.env.FRONTEND_URL}/password/reset/${resetToken}`;

//     const message = `Your Reset Password Token is:- \n\n ${resetPasswordUrl} \n\n If you have not requested this email then please ignore it.`

//     try {
//         sendEmail({
//             email: user.email,
//             subject: "App Reset Password",
//             message
//         });
//         res.status(200).json({
//             success: true,
//             message: "Email Sent Successfully"
//         })
//     }
//     catch (err) {
//         user.resetPasswordToken = undefined;
//         user.resetPasswordExpire = undefined;
//         await user.save({ validateBeforeSave: false });
//         return next(new ErrorHandler("Cannot send reset password token.", 500))
//     }

// });
export const forgotPassword = asyncErrorHandler(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email });

  if (!user) {
    return next(new ErrorHandler("Email not registered", 404));
  }

  const resetToken = crypto.randomBytes(20).toString("hex");
  user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;

  await user.save({ validateBeforeSave: false });

  const resetPasswordUrl = `${process.env.FRONTEND_URL}/password/reset/${resetToken}`;
  const message = `
    <p>Your reset password link is:</p>
    <a href="${resetPasswordUrl}">${resetPasswordUrl}</a>
    <p>If you didn't request this, you can ignore this email.</p>
  `;

  // 👉 Push job to Redis
  const emailJob = JSON.stringify({
    email: user.email,
    subject: "App Reset Password",
    message,
  });

  await rClient.lPush("emailQueue", emailJob);

  res.status(200).json({
    success: true,
    message: "Reset password email job queued",
  });
});



// reset Password
export const resetPassword = asyncErrorHandler(async (req, res, next) => {
    const { token } = req.params;
    const resetPasswordToken = crypto.createHash("sha256").update(token).digest("hex");

    // console.log("resetPasswordToken", resetPasswordToken)

    const user = await User.findOne({
        resetPasswordToken,
        // resetPasswordExpire: { $gt: Date.now() }, // greater than current date
    });
    if (!user || user.resetPasswordExpire < Date.now()) {
        return next(new ErrorHandler("Reset password token is invalid or has been expired.", 400));
    }
    if (req.body.password !== req.body.confirmPassword) {
        return next(new ErrorHandler("Password does not match", 400));
    }

    const hashedPassword = bcrypt.hashSync(req.body.password, 10) 

    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const userResponse = {
        email: user.email,
        name: user.name,
        phone: user.phone
    }

    const tokenu = jwt.sign(
        {
            id: user._id
        },
        process.env.JWT_SECRETU,
        {
            expiresIn: process.env.JWT_EXPIRESU,
        }
    );
    res.status(200).cookie("tokenu", tokenu, {
        expiresIn: new Date(Date.now() + Number(process.env.COOKIE_EXPIRES) * 24 * 60 * 60 * 1000),
        httpOnly: true,
        // secure:true,
        // sameSite: "Strict"
    }).json({
        success: true,
        message: "Password reset successully",
        userResponse,
    })
});

export const registerUser = asyncErrorHandler(async (req, res, next) => {

  if (!req.files || Object.keys(req.files).length === 0) {
    return next(new ErrorHandler("Avatar Required!", 400));
  }
  const { avatar } = req.files;
  const allowedFormats = ["image/png", "image/jpeg", "image/webp", "image/avif"];
  if (!allowedFormats.includes(avatar.mimetype)) {
    return next(new ErrorHandler("File Format Not Supported", 400));
  }
  const { name, gender, phone, email, password, role } = req.body;
  if (!name || !gender || !phone || !email || !role || !password) {
    return next(new ErrorHandler("Fill the credentials", 400));
  }

  const userExist = await User.findOne({ email });
  if (userExist) {
    throw new ErrorHandler('User already exists', 400);
  }


  const cloudinaryResponse = await cloudinary.uploader.upload(avatar.tempFilePath);
  if (!cloudinaryResponse || cloudinaryResponse.error) {
    console.error("Cloudinary Error:", cloudinaryResponse.error || "Unknown Cloudinary Error");
    throw new ErrorHandler("Failed to upload avatar to Cloudinary", 500);
  }

  
  if (!validatePhoneNumber(phone)) {
    return next(new ErrorHandler("Invalid phone number", 400));
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  const user = new User({
    name,
    gender,
    phone,
    role,
    email,
    password: hashedPassword,
    avatar: {
      public_id: cloudinaryResponse.public_id,
      url: cloudinaryResponse.secure_url,
    },
  });


  const tokenu = jwt.sign({ id: user._id }, process.env.JWT_SECRETU, {
    expiresIn: process.env.JWT_EXPIRESU,
  });

  user.token = tokenu;

  await user.save();

  const userResponse = {
    email: user.email,
    name: user.name,
    phone: user.phone,
    gender: user.gender,
    role: user.role,
    avatar: user.avatar.url
  }


  res
    .status(200)
    .cookie("tokenu", tokenu, {
      expires: new Date(Date.now() + Number(process.env.COOKIE_EXPIRES) * 24 * 60 * 60 * 1000),
      httpOnly: true,
      //secure: true,
      //sameSite: "Strict"
    })
    .json({
      success: true,
      message: "user register",
      userResponse
    });

});



// LOGIN User->
export const loginUser = asyncErrorHandler(async (req, res, next) => {
  const { email, password, role } = req.body;
  if (!email || !password || !role) {
    return next(new ErrorHandler("Fill the credentials", 400));
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return next(new ErrorHandler("User not registered", 400));
  }
  const passwordCompare = bcrypt.compareSync(password, user.password);
  if (!passwordCompare) {
    return next(new ErrorHandler("Correct your password", 400));
  }

  const UserRole = user.role;
  if (UserRole !== role) {
    return next(new ErrorHandler("User not associated with this role", 400));
  }

  const tokenu = jwt.sign(
    {
      id: user._id,
    },
    process.env.JWT_SECRETU,
    {
      expiresIn: process.env.JWT_EXPIRESU,
    }
  );
  user.token = tokenu;

  const userResponse = {
    email: user.email,
    name: user.name,
    phone: user.phone,
    gender: user.gender,
  }

  res
    .status(200)
    .cookie("tokenu", tokenu, {
      expires: new Date(Date.now() + Number(process.env.COOKIE_EXPIRES) * 24 * 60 * 60 * 1000),
      httpOnly: true,
      //sameSite: "Strict",
      //secure: true
    })
    .json({
      success: true,
      message: "User successfully login",
      userResponse
    });

});




// LOGOUT User->
export const logOutUser = asyncErrorHandler(async (req, res, next) => {
  res
    .status(200)
    .cookie("tokenu", "", {
      expires: new Date(Date.now()),
      httpOnly: true,
      //secure: true,
      //sameSite: "Strict"
    })
    .json({
      message: "Logged Out",
      success: true,
    });
});



// DELETE User
export const deleteUser = asyncErrorHandler(async (req, res, next) => {
  const user = req.user;
  const userId = user._id;
  const findUser = await User.findById(userId);
  if (!findUser) {
    return next(new ErrorHandler("Cannot find User", 400))
  }
  await findUser.deleteOne()
  res
    .status(200)
    .json({ message: "User deleted", success: true })

});


// Our Profile->
export const getParticularUser = asyncErrorHandler(async (req, res, next) => {
  let user = req.user;
  const userId = user._id;
  user = await User.findById(userId);
  if (!user) {
    return next(new ErrorHandler("User not found", 400))
  }

  res
    .status(200)
    .json({ message: "user achieved", success: true, user });
});


// Get Users->
export const getUsers = asyncErrorHandler(async (req, res, next) => {
  const users = await User.find({ role: "User" });

  if (!users) {
    return next(new ErrorHandler("Users not found", 400))
  }

  res
    .status(200)
    .json({ message: "user achieved", success: true, users });
});



// Update User Details->
export const updateUserDetails = asyncErrorHandler(async (req, res, next) => {

  const userId = req.user._id;

  const {
    name,
    phone,
    email,
    gender
  } = req.body;

  const findUser = User.findById(userId);
  if (!findUser) {
    return next(new ErrorHandler("Cannot find User", 400));
  }
  const user = await User.findByIdAndUpdate(
    userId,
    {
      name,
      phone,
      email,
      gender
    },
    { new: true, runValidators: true, useFindAndModify: false }
  );


  const userResponse = {
    email: user.email,
    name: user.name,
    phone: user.phone, 
    gender:user.gender
  }

  res
    .status(200)
    .json({ message: "User Details Updated", success: true, userResponse });
});


export const updateUserPassword = asyncErrorHandler(async (req, res, next) => {

  const user = req.user;
  const userId = user._id;

  const {
    oldPassword,
    newPassword
  } = req.body;

  const findUser = User.findById(userId);
  if (!findUser) {
    return next(new ErrorHandler("Cannot find User", 400));
  }
  const isPasswordCorrect = bcrypt.compareSync(oldPassword, findUser.password)
  if (!isPasswordCorrect) {
    return next(new ErrorHandler("Password do not match"));
  }
  const hashedPassword = bcrypt.hashSync(newPassword, 10);
  const userUpdated = await User.findByIdAndUpdate(
    userId,
    {
      password: hashedPassword
    },
    { new: true, runValidators: true, useFindAndModify: false }
  );

  res
    .status(200)
    .json({ message: "User Password Updated", success: true, userUpdated });
});


