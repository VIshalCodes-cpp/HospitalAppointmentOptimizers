const mongoose = require("mongoose");

const PatientSchema = new mongoose.Schema(
	{
		userId: String,
		username: String,
		fullName: String,
		email: String,
		phone: String,
		dateOfBirth: Date,
		gender: String,
		bloodGroup: String,
		address: String,
		emergencyContact: {
			name: String,
			relationship: String,
			phone: String,
		},
		medicalHistory: [
			{
				condition: String,
				diagnosedDate: Date,
				status: String,
			},
		],
		allergies: [String],
		insuranceProvider: String,
		insurancePolicyNumber: String,
		preferredHospital: String,
		preferredDepartment: String,
		preferredDoctor: String,
		nextRegularCheckupDate: Date,
		careNotes: String,
	},
	{ timestamps: true }
);

module.exports = mongoose.model("Patient", PatientSchema);
