const mongoose = require("mongoose");

const DoctorSchema = new mongoose.Schema(
	{
		userId: String,
		username: String,
		fullName: String,
		email: String,
		phone: String,
		specialization: String,
		qualifications: String,
		licenseNumber: String,
		hospital: String,
		department: String,
		experience: Number,
		consultationFee: Number,
		availability: {
			monday: { startTime: String, endTime: String, isAvailable: Boolean },
			tuesday: { startTime: String, endTime: String, isAvailable: Boolean },
			wednesday: { startTime: String, endTime: String, isAvailable: Boolean },
			thursday: { startTime: String, endTime: String, isAvailable: Boolean },
			friday: { startTime: String, endTime: String, isAvailable: Boolean },
			saturday: { startTime: String, endTime: String, isAvailable: Boolean },
			sunday: { startTime: String, endTime: String, isAvailable: Boolean },
		},
		bio: String,
		rating: Number,
		totalReviews: Number,
		status: { type: String, enum: ["active", "inactive", "on-leave"], default: "active" },
	},
	{ timestamps: true }
);

module.exports = mongoose.model("Doctor", DoctorSchema);
