import mongoose from "mongoose";


const CategorySchema = new mongoose.Schema({
    id:{type: String,
    required: [true,"Category ID Is Required"],
    unique: true,
    trim: true
    },
    name:{
        type: String,
        required: [true,"Category Name Is Required"],
        trim: true
    },
    status:{
        type: String,
        enum: ["active","inactive"],
        default: "active"
    },
},
{
    timestamps: true
}
)

export default mongoose.models.Category ||  mongoose.model("Category",CategorySchema)


