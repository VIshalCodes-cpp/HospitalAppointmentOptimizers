const mongoose = require("mongoose");

const AppointmentSchema = new mongoose.Schema(
	{
		appointmentId: String,
		patientId: String,
		doctorId: String,
		patientName: String,
		doctorName: String,
		specialization: String,
		hospital: String,
		appointmentDate: Date,
		appointmentTime: String,
		duration: Number,
		status: { type: String, enum: ["confirmed", "pending", "cancelled", "completed"], default: "pending" },
		urgency: { type: String, enum: ["normal", "high", "urgent"], default: "normal" },
		reason: String,
		notes: String,
		consultationFee: Number,
		paymentStatus: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
		reminder: {
			emailSent: Boolean,
			smsSent: Boolean,
			sentAt: Date,
		},
		cancelledAt: Date,
	},
	{ timestamps: true }
);

AppointmentSchema.index({ patientId: 1, appointmentDate: 1 });
AppointmentSchema.index({ doctorId: 1, appointmentDate: 1 });

module.exports = mongoose.model("Appointment", AppointmentSchema);
