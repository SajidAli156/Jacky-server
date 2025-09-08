import mongoose, { mongo } from "mongoose";

const instructorAppointmentAtHomeSchema = new mongoose.Schema({
    instructorId:{
        type:mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    duration:{
        type:String,
    },
    date:{
        type:String,
    },
    dogBreed:{
        type:String,
    },
    dogAge:{
        type:String,
    },

    docAvatar:{
        public_id:String,
        url:String,
    },
    dogName:String,
    dogNature:{
        type:String,
        enum:{
            values:["Friendly","NotFriendly"],
            message:"Invalid dog nature",
        }
    },
    dogWeight: String,
      animalAggression:{
        type:String,
        enum:{
            values:["Yes","No"],
            message:"Invalid animal aggression",
        }
      },
      dogGender:{
        type:String,
        enum:{
            values:["Male","Female"],
            message:"Gender must be Male or Female",
        }
    },
    address:{
        type:String,
    },
    purpose:{
        type:String,
        enum:["Grooming","Nails","Walk","TakeCareForAWhile","Training","Other"],
        message:"Invalid purpose"
    },
    // training:{
    //     type:String,
    //     enum:["BasicCommands","Searching","Guarding","ImprovingAthletics","TeachingMannersToHim"],
    // },
    createdBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
    },
    status:{
        type:String,
        enum:["Pending","Accepted","Rejected"],
        default:"Pending",
    },
},{timestamps:true});

const instructorAppointmentAtHome = mongoose.model('InstructorAppointmentAtHome',instructorAppointmentAtHomeSchema);
export default instructorAppointmentAtHome;