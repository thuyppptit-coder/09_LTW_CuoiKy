import mongoose from "mongoose";
import Contract from "../models/Contract.js";

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const indexes = await Contract.collection.indexes().catch((error) => {
            if (error.code === 26) return [];
            throw error;
        });
        const obsoleteActiveRoomIndex = indexes.find(
            (index) =>
                index.unique &&
                index.key?.roomId === 1 &&
                index.partialFilterExpression?.status === "active"
        );
        if (obsoleteActiveRoomIndex) {
            await Contract.collection.dropIndex(obsoleteActiveRoomIndex.name);
        }
        await Contract.createIndexes();
        console.log("Đã kết nối MongoDB");
    } catch (error) {
        console.error("Lỗi kết nối MongoDB:", error.message);
        process.exit(1); // Dừng hẳn server nếu không kết nối được database
    }
};

export default connectDB;