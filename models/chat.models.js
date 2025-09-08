import mongoose from 'mongoose'

const chatSchema = new mongoose.Schema({
    user:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    message:{
        type:String,
    },
    roomId:{
        type: String,
        enum:{
            values: ['1', '2', '3'],
            message: 'Invalid room id',
        }
    }
},{
    timestamps:true
})

const chat = mongoose.model('Chat',chatSchema)
export default chat