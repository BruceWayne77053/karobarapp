import mongoose from "mongoose"


const CustomerSchema = new mongoose.Schema({
    name:{
        type: String,
        required: [true,"Customer Name is required"],
        trim: true
    },
    phone:{
        type: String,
        required: [true,"Customer Phone is required"],
        trim: true
    },
    initialBalance:{
        type: Number,
        default: 0
    },
    status: {
      type: String,
      enum: ["active", "inactive"], // Only allows these two values
      default: "active",
    },
    },
    {
        timestamps: true,
    }
)

export default mongoose.models.Customer || mongoose.model("Customer", CustomerSchema)
