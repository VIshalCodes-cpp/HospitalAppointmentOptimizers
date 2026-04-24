const mongoose = require("mongoose");

const OtpRequestSchema = new mongoose.Schema(
	{
		requestId: String,
		username: String,
		role: String,
		email: String,
		otpCode: String,
		isVerified: { type: Boolean, default: false },
		attempts: { type: Number, default: 0 },
		maxAttempts: { type: Number, default: 5 },
		expiresAt: Date,
		verifiedAt: Date,
		passwordResetAt: Date,
	},
	{ timestamps: true }
);

OtpRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("OtpRequest", OtpRequestSchema);
