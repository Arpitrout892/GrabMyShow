import mongoose from "mongoose";
import { configureMongoDns } from "./mongoDns.js";

const connectDB = async () => {
    try {
        configureMongoDns(process.env.MONGODB_URI, process.env.MONGO_DNS_SERVERS);
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("✅ MongoDB Connected");
    } catch (error) {
        console.log("❌ MongoDB Connection Failed");
        console.error(error.name, error.code);
        process.exit(1);
    }
};

export default connectDB;
