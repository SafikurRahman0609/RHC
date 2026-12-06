import mongoose from "mongoose";

export async function connectDatabase() {
    if(!process.env.MONGODB_URI){
        throw new Error("MONGODB_URI is missing")
    }

    await mongoose.connect(process.env.MONGODB_URI, {
        dbName: "rhc_development",
        serverSelectionTimeoutMS: 10000
    });

    console.log("MongoDB connected");
}