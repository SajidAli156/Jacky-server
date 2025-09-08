import InstructorAppointmentAtHome from "../models/instructorAppointmentAtHome.models.js";
import asyncErrorHandler from "../utils/asyncErrorHandler.js";
import ErrorHandler from "../utils/errorMiddleware.js";
import cloudinary from 'cloudinary'

// create instructorAtHome appointment
export const createInstructorAppointmentAtHome = asyncErrorHandler(
  async (req, res, next) => {

    if (!req.files || Object.keys(req.files).length === 0) {
      return next(new ErrorHandler("Avatar Required!", 400));
    }
    const { docAvatar } = req.files;
    const allowedFormats = ["image/png", "image/jpeg", "image/webp", "image/avif"];
    if (!allowedFormats.includes(docAvatar.mimetype)) {
      return next(new ErrorHandler("File Format Not Supported", 400));
    }
    const cloudinaryResponse = await cloudinary.uploader.upload(
      docAvatar.tempFilePath
    );
    const {instructorId} = req.params;
    console.log("instructorId",instructorId);
    const user = req.user;
    const userId = user._id;
    const {
      duration,
      date,
      dogBreed,
      dogAge,
      dogName,
      dogNature,
      dogWeight,
      animalAggression,
      dogGender,
      purpose,address
      
    } = req.body;
    if (
      !duration ||
      !date ||
      !dogBreed ||
      !dogAge ||
      !dogName ||
      !dogNature ||
      !dogWeight ||
      !animalAggression ||
      !dogGender ||
      !purpose || !address
      
    
    ) {
      return next(new ErrorHandler("Fill all the credentials", 400));
    }
   
    if (!cloudinaryResponse || cloudinaryResponse.error) {
      console.error(
        "Cloudinary Error:",
        cloudinaryResponse.error || "Unknown Cloudinary Error"
      );
      return next(
        new ErrorHandler("Failed To Upload Doctor Avatar To Cloudinary", 500)
      );
    }
    const appointment = new InstructorAppointmentAtHome({
      instructorId,
      duration,
      date,
      dogBreed,
      dogAge,
      address,
      purpose,
      dogName,
      dogNature,
      dogWeight,
      animalAggression,
      dogGender,
      docAvatar: {
        public_id: cloudinaryResponse.public_id,
        url: cloudinaryResponse.secure_url,
      },
    });
    appointment.status = "Pending";
    appointment.createdBy = userId;
    await appointment.save();
    res.status(200).json({ message: "appointment created", success: true });
  }
);

// get All AppointmentsForHome->
export const getAllAppointmentsForHomeVisit = asyncErrorHandler(
  async (req, res, next) => {
    const appointments = await InstructorAppointmentAtHome.find()
    if (!appointments) {
      return next(new ErrorHandler("No appointments found", 404));
    }
    res.status(200).json({ appointments, success: true });
  }
);

// get appointments for a particular instructor->
export const getInstructorAppointmentsForHomeVisit = asyncErrorHandler(
  async (req, res, next) => {
    const instructorId = req.params.instructorId;
    const appointments = await InstructorAppointmentAtHome.find({
      instructor: instructorId,
    }).populate("instructor", "name email");
    if (!appointments) {
      return next(
        new ErrorHandler("No appointments found for this instructor", 404)
      );
    }
    res.status(200).json({ appointments, success: true });
  }
);



// update appointment with Accepted, Rejected or Pending
export const updateAppointmentStatus = asyncErrorHandler(
  async (req, res, next) => {
  
    const { status } = req.body;
    const appointment = await InstructorAppointmentAtHome.find();
    if (!appointment) {
      return next(new ErrorHandler("Appointment not found", 404));
    }
    res.status(200).json({ appointment, success: true });
  }
);

// delete appointment by user->
export const deleteAppointment = asyncErrorHandler(async (req, res, next) => {
  const appointmentId = req.params.appointmentId;
  const appointment = await InstructorAppointmentAtHome.findById(
    appointmentId
  );
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found", 404));
  }
  
  appointment.deleteOne();

  res
    .status(200)
    .json({ success: true, message: "Appointment deleted successfully",appointment });
});
