// import mongoose from "mongoose";

// const instructionSchema = new mongoose.Schema({
//     title:{
//         type:String,
//     },
//     description:{
//         type:String,
//     },
// });

// const instruction = mongoose.model('Instruction',instructionSchema);

// export default instruction;


import mongoose from "mongoose";

const instructionSchema = new mongoose.Schema({
  title: {
    type: String,
    index: true, // Enables fast lookup by title
  },
  description: {
    type: String,
  },
});

// Optional: Full-text search index (if needed)
instructionSchema.index({ title: 'text', description: 'text' });

const instruction = mongoose.model('Instruction', instructionSchema);

export default instruction;
