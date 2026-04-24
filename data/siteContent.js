const SiteContent = require("../models/SiteContent");

let cachedContent = null;
let cacheExpiry = null;

const siteContent = {
  async getSiteContent() {
    if (cachedContent && cacheExpiry && Date.now() < cacheExpiry) {
      return cachedContent;
    }

    try {
      const content = await SiteContent.findOne().lean();
      if (!content) {
        console.warn("No site content found in database, returning defaults");
        return this.getDefaults();
      }
      cachedContent = content;
      cacheExpiry = Date.now() + 5 * 60 * 1000;
      return content;
    } catch (error) {
      console.error("Error fetching site content:", error.message);
      return this.getDefaults();
    }
  },

  getDefaults() {
    return {
      brand: {
        name: "Hospital Appointment Optimizer",
        tagline: "Optimizing doctor availability with AI",
        copyrightYear: new Date().getFullYear(),
      },
  nav: {
    links: [
      { label: "Features", href: "/home#features" },
      { label: "For Patients", href: "/patient/login" },
      { label: "For Doctors", href: "/doctor/login" },
      { label: "Pricing", href: "/home#pricing" },
    ],
    login: { label: "Admin Login", href: "/admin/login" },
    cta: { label: "Get started", href: "/site/login" },
  },
  hero: {
    kicker: "AI-Powered Hospital Flow",
    title: "Hospital Appointment Optimizer",
    copy:
      "Deliver premium patient access with intelligent slot matching, urgency-first triage, and dependable care coordination across every department.",
    actions: [
      { label: "Get started - it's free", href: "/service", type: "brand" },
      { label: "Explore features", href: "/about", type: "ghost" },
    ],
    bullets: [
      "AI-assisted scheduling with urgent case priority",
      "Separate experiences for patients and doctors",
      "Real-time slot availability and notifications",
      "Admin dashboard with audit logs",
    ],
    trustChips: ["30+ Partner Clinics", "99.9% Uptime", "Secure Patient Data"],
    scheduleCard: {
      eyebrow: "Next available",
      doctor: "Dr. Asha Verma",
      hospital: "Cardiology • CityCare Hospital",
      date: "Mon, 10 Nov • 11:00",
      times: ["10:30", "11:00", "11:30", "12:00", "12:30", "13:00"],
      cta: { label: "Book now", href: "/service" },
    },
    scheduleCards: [
      {
        eyebrow: "Next available",
        doctor: "Dr. Asha Verma",
        hospital: "Cardiology • CityCare Hospital",
        department: "Cardiology",
        experience: "11 yrs",
        rating: "4.9",
        consultMode: "In-clinic",
        date: "Today",
        times: ["10:30", "11:00", "11:30", "12:00", "12:30", "13:00"],
        cta: { label: "Book now", href: "/service" },
      },
      {
        eyebrow: "Neurology",
        doctor: "Dr. Ravi Menon",
        hospital: "Neuro Care • Pulse Hospital",
        department: "Neurology",
        experience: "9 yrs",
        rating: "4.8",
        consultMode: "Hybrid",
        date: "Today",
        times: ["09:45", "10:15", "10:45", "11:15", "11:45", "12:15"],
        cta: { label: "Book slot", href: "/service" },
      },
      {
        eyebrow: "Orthopedics",
        doctor: "Dr. Neha Sinha",
        hospital: "Ortho Wing • Metro Hospital",
        department: "Orthopedics",
        experience: "12 yrs",
        rating: "4.9",
        consultMode: "In-clinic",
        date: "Today",
        times: ["11:10", "11:40", "12:10", "12:40", "13:10", "13:40"],
        cta: { label: "Book slot", href: "/service" },
      },
      {
        eyebrow: "Pediatrics",
        doctor: "Dr. Kiran Joshi",
        hospital: "Child Care • Sunrise Hospital",
        department: "Pediatrics",
        experience: "10 yrs",
        rating: "4.7",
        consultMode: "In-clinic",
        date: "Today",
        times: ["10:20", "10:50", "11:20", "11:50", "12:20", "12:50"],
        cta: { label: "Book slot", href: "/service" },
      },
      {
        eyebrow: "Dermatology",
        doctor: "Dr. Meera Nair",
        hospital: "Skin Care • Horizon Clinic",
        department: "Dermatology",
        experience: "8 yrs",
        rating: "4.8",
        consultMode: "Hybrid",
        date: "Today",
        times: ["09:20", "09:50", "10:20", "10:50", "11:20", "11:50"],
        cta: { label: "Book slot", href: "/service" },
      },
    ],
  },
  banner: {
    kicker: "Live Care Operations",
    title: "Cut waiting time and route critical patients first",
    text:
      "Coordinate doctors, rooms, and patient urgency in one real-time control layer that keeps care quality high during peak hours.",
    stats: [
      { value: "42%", label: "Faster slot confirmation" },
      { value: "24/7", label: "Automated scheduling" },
      { value: "15 min", label: "Average urgent match" },
    ],
    cta: { label: "Start free", href: "/service" },
  },
  features: {
    kicker: "Smart Access To Care",
    title: "Popular Departments",
    copy:
      "Explore high-demand specialties with fast triage, dependable specialists, and optimized appointment windows.",
    cta: { label: "Explore Departments", href: "/service" },
    ctaVariants: {
      premium: "Explore Departments",
      short: "View Departments",
      patient: "Find a Specialist",
      doctor: "Review Department Load",
      admin: "Open Operations View",
    },
  },
  services: [
    { title: "Cardiology", image: "/images/cardiology.jpg", badge: "Top Rated", loginRole: "patient" },
    { title: "Neurology", image: "/images/neurology.jpg", badge: "Fast Access", loginRole: "patient" },
    { title: "Orthopedics", image: "/images/Ortho.jpg", badge: "Expert Team", loginRole: "patient" },
    { title: "Pediatrics", image: "/images/pediatrics.jpg", badge: "Family Choice", loginRole: "patient" },
    { title: "Dentistry", image: "/images/Dentist.jpg", badge: "24/7 Care", loginRole: "patient" },
    { title: "Dermatology", image: "/images/Dermatologist.jpg", badge: "Skin Experts", loginRole: "patient" },
    { title: "Ophthalmology", image: "/images/Opthalmologist.jpg", badge: "Vision Focus", loginRole: "patient" },
  ],
  process: {
    kicker: "How It Works",
    title: "Book in minutes, not days",
    copy:
      "Our optimizer prioritizes urgency, doctor availability, and travel constraints to produce practical appointment suggestions for each patient.",
    cta: { label: "Talk to care coordinator", href: "/contact" },
    chips: ["2-min symptom intake", "Smart doctor matching", "Auto reminders"],
    steps: [
      {
        number: "01",
        title: "Share your symptoms",
        text: "Submit condition details and preferred timing in one form.",
        loginRole: "patient",
      },
      {
        number: "02",
        title: "Get optimized slots",
        text: "See the best doctor-time combinations ranked by fit.",
        loginRole: "patient",
      },
      {
        number: "03",
        title: "Confirm instantly",
        text: "Lock your appointment and receive reminders automatically.",
        loginRole: "patient",
      },
    ],
  },
  pricing: {
    kicker: "Pricing",
    title: "Simple plans for every hospital size",
    copy:
      "Start with a lightweight setup, then scale to enterprise-grade scheduling and operational control when your network grows.",
    plans: [
      { label: "Starter - Free trial", loginRole: "site" },
      { label: "Growth - Custom monthly", loginRole: "site" },
      { label: "Enterprise - Dedicated deployment", loginRole: "admin" },
    ],
  },
  intelligence: {
    kicker: "Operational Intelligence",
    title: "Live command center for care flow",
    copy:
      "Track capacity pressure, triage quality, and queue shifts with one shared real-time operations layer.",
    metrics: [
      { value: "97%", label: "Predictive slot accuracy", loginRole: "admin" },
      { value: "3.2m", label: "Avg. booking completion", loginRole: "patient" },
      { value: "68%", label: "Less overbooking", loginRole: "doctor" },
      { value: "22%", label: "No-show reduction", loginRole: "admin" },
    ],
    timeline: [
      {
        time: "08:20",
        title: "Morning surge detected",
        text: "Auto-expanded orthopedics and pediatrics capacity.",
        loginRole: "admin",
      },
      {
        time: "10:05",
        title: "Urgent cardiology routed",
        text: "Matched with nearest specialist in 11 minutes.",
        loginRole: "doctor",
      },
      {
        time: "12:45",
        title: "Queue rebalance applied",
        text: "Redistributed routine follow-ups to evening slots.",
        loginRole: "admin",
      },
    ],
  },
  pathways: {
    kicker: "Care Pathways",
    title: "Purpose-built journeys for every patient profile",
    copy:
      "Configure pathways that adapt urgency, specialty, and follow-up cadence based on patient context.",
    tracks: [
      {
        name: "Emergency Assist",
        tag: "Critical",
        detail:
          "Immediate triage scoring, rapid escalation, and specialist-first routing.",
        loginRole: "doctor",
      },
      {
        name: "Chronic Follow-up",
        tag: "Continuity",
        detail:
          "Consistent doctor assignment and spacing-aware recurring care visits.",
        loginRole: "patient",
      },
      {
        name: "Family Care Loop",
        tag: "Multi-patient",
        detail:
          "Synchronized schedules for guardians, children, and elder family members.",
        loginRole: "patient",
      },
    ],
  },
  testimonials: {
    kicker: "Success Stories",
    title: "Trusted by care teams that run at scale",
    quotes: [
      {
        quote:
          "We cut front-desk pressure dramatically. The optimizer gives our staff confidence during peak traffic.",
        author: "Ritika Menon",
        role: "Operations Manager, MetroCare",
        loginRole: "admin",
      },
      {
        quote:
          "Doctor utilization is finally balanced. We now spend less time firefighting and more time improving service quality.",
        author: "Dr. Vikas Rao",
        role: "Clinical Lead, Aster Point",
        loginRole: "doctor",
      },
      {
        quote:
          "Patients notice the difference immediately: fewer delays, faster confirmations, and clearer communication.",
        author: "Nitin Sahu",
        role: "Patient Experience Head, CityPulse",
        loginRole: "patient",
      },
    ],
  },
  faqs: {
    kicker: "FAQ",
    title: "What hospital teams usually ask first",
    items: [
      {
        q: "Can this work with our current doctor roster and shift model?",
        a:
          "Yes. The platform supports fixed, rotating, and hybrid schedules with role-based visibility across departments.",
        loginRole: "admin",
      },
      {
        q: "How quickly can we go live?",
        a:
          "Most hospitals start with a pilot in days and then expand department by department with minimal training overhead.",
        loginRole: "site",
      },
      {
        q: "Is patient data protected?",
        a:
          "Data is protected with strict access controls, audit trails, and encryption best practices for operational workflows.",
        loginRole: "patient",
      },
    ],
  },
  footer: {
    copy:
      "Built for hospitals that need smarter scheduling, better patient flow, and dependable care access.",
    quickLinksTitle: "Quick Links",
    quickLinks: [
      { label: "Features", href: "/home#features" },
      { label: "Patients", href: "/patient/login" },
      { label: "Doctors", href: "/doctor/login" },
      { label: "Pricing", href: "/home#pricing" },
    ],
    contactTitle: "Contact",
    email: "care@hospitaloptimizer.in",
    phone: "+91 1800 123 456",
    hours: "Mon-Sat, 8:00 AM - 8:00 PM",
    demoLink: { label: "Request a live demo", href: "/contact" },
  },
      admin: {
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
      },
    };
  },
};

module.exports = siteContent;
