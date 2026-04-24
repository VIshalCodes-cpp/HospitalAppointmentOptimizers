const mongoose = require("mongoose");

const AuditLogSchema = new mongoose.Schema(
	{
		logId: String,
		adminId: String,
		adminName: String,
		action: String,
		target: String,
		details: String,
		changes: mongoose.Schema.Types.Mixed,
		ipAddress: String,
		userAgent: String,
		status: { type: String, enum: ["success", "failed"], default: "success" },
		timestamp: { type: Date, default: Date.now },
	},
	{ timestamps: true }
);

AuditLogSchema.index({ adminId: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1 });

module.exports = mongoose.model("AuditLog", AuditLogSchema);
