const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
	{
		username: { type: String, required: true, unique: false },
		email: { type: String, required: true },
		password: { type: String, required: true },
		role: { type: String, enum: ["admin", "doctor", "patient"], required: true },
		fullName: String,
		phone: String,
		status: { type: String, enum: ["active", "inactive", "suspended"], default: "active" },
		lastLogin: Date,
	},
	{ timestamps: true }
);

UserSchema.index({ username: 1, role: 1 });

module.exports = mongoose.model("User", UserSchema);
