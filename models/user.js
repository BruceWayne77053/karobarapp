import mongoose from "mongoose"


const ProductSchema = new mongoose.Schema({
    
    name:{
        type: String,
        required: [true,"Name is required"],
        trim: true
    },
    email:{
        type: String,
        required: [true,"Email is required"]
    },
    password:{
        type: String,
        required: [true,"Password is required"]
    },
    },
    {
        timestamps: true,
    }
)

export default mongoose.models.Product || mongoose.model("Product", ProductSchema)
