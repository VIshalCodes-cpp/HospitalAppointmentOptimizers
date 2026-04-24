const mongoose = require("mongoose");

const DepartmentSchema = new mongoose.Schema(
	{
		deptId: String,
		title: String,
		image: String,
		badge: String,
		description: String,
		availableDoctors: Number,
		avgWaitTime: String,
		totalAppointments: Number,
		rating: Number,
	},
	{ timestamps: true }
);

module.exports = mongoose.model("Department", DepartmentSchema);
