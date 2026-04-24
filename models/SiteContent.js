const mongoose = require("mongoose");

const SiteContentSchema = new mongoose.Schema(
	{
		brand: {
			name: String,
			tagline: String,
			copyrightYear: Number,
		},
		nav: {
			links: [
				{
					label: String,
					href: String,
				},
			],
			login: {
				label: String,
				href: String,
			},
			cta: {
				label: String,
				href: String,
			},
		},
		hero: {
			kicker: String,
			title: String,
			copy: String,
			actions: [
				{
					label: String,
					href: String,
					type: String,
				},
			],
			bullets: [String],
			trustChips: [String],
			scheduleCard: {
				eyebrow: String,
				doctor: String,
				hospital: String,
				date: String,
				times: [String],
				cta: {
					label: String,
					href: String,
				},
			},
		},
		banner: {
			kicker: String,
			title: String,
			text: String,
			stats: [
				{
					value: String,
					label: String,
				},
			],
			cta: {
				label: String,
				href: String,
			},
		},
		features: {
			kicker: String,
			title: String,
			copy: String,
			cta: {
				label: String,
				href: String,
			},
		},
		services: [
			{
				title: String,
				image: String,
				badge: String,
			},
		],
		process: {
			kicker: String,
			title: String,
			copy: String,
			cta: {
				label: String,
				href: String,
			},
			chips: [String],
			steps: [
				{
					number: String,
					title: String,
					text: String,
				},
			],
		},
		pricing: {
			kicker: String,
			title: String,
			copy: String,
			plans: [String],
		},
		footer: {
			copy: String,
			quickLinksTitle: String,
			quickLinks: [
				{
					label: String,
					href: String,
				},
			],
			contactTitle: String,
			email: String,
			phone: String,
			hours: String,
			demoLink: {
				label: String,
				href: String,
			},
		},
		admin: {
			welcome: String,
			title: String,
			description: String,
			stats: [
				{
					label: String,
					value: String,
					note: String,
				},
			],
			activity: [
				{
					time: String,
					title: String,
					detail: String,
				},
			],
			actions: [String],
		},
	},
	{ timestamps: true }
);

module.exports = mongoose.model("SiteContent", SiteContentSchema);
