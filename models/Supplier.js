import mongoose from "mongoose"


const SupplierSchema = new mongoose.Schema({
    name:{
        type: String,
        required: [true,"Supplier Name is required"],
        trim: true
    },
    phone:{
        type: String,
        required: [true,"Supplier Phone is required"],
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

export default mongoose.models.Supplier || mongoose.model("Supplier", SupplierSchema)
