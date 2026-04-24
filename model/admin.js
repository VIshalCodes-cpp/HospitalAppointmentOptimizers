const adminData = {
	welcome: "Operations control center",
	title: "Admin dashboard",
	description:
		"Monitor appointment demand, review doctor coverage, and keep the scheduling workflow running smoothly.",
	stats: [
		{ label: "Pending appointments", value: "128", note: "+12 today" },
		{ label: "Doctors on shift", value: "34", note: "6 departments active" },
		{ label: "Urgent cases routed", value: "19", note: "Average 11 min" },
		{ label: "System uptime", value: "99.9%", note: "Last 30 days" },
	],
	activity: [
		{
			time: "08:15",
			title: "Pediatrics queue balanced",
			detail: "4 slots released after a doctor reschedule.",
		},
		{
			time: "09:40",
			title: "Urgent cardiology case matched",
			detail: "Patient routed to Dr. Asha Verma in 12 minutes.",
		},
		{
			time: "11:05",
			title: "Reminder burst delivered",
			detail: "Automated confirmations sent to 67 patients.",
		},
	],
	actions: [
		"Review scheduling alerts",
		"Approve doctor availability changes",
		"Export daily operations summary",
	],
	auth: {
		defaultUsername: process.env.ADMIN_USERNAME || "admin",
		defaultPassword: process.env.ADMIN_PASSWORD || "admin123",
	},
};

module.exports = adminData;