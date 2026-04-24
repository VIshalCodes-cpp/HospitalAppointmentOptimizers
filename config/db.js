const mongoose = require("mongoose");

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/hospitalappointmentoptimizer";

async function connectDB() {
	try {
		await mongoose.connect(MONGODB_URI);
		console.log("✓ MongoDB connected successfully");
		return mongoose.connection;
	} catch (error) {
		console.error("✗ MongoDB connection failed:", error.message);
		throw error;
	}
}

function disconnectDB() {
	return mongoose.disconnect();
}

module.exports = {
	connectDB,
	disconnectDB,
	mongoose,
};
