const crypto = require("crypto");
const express = require("express");
const nodemailer = require("nodemailer");
const siteContent = require("../data/siteContent");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

const router = express.Router();

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const DOCTOR_USERNAME = process.env.DOCTOR_USERNAME || "doctor";
const DOCTOR_PASSWORD = process.env.DOCTOR_PASSWORD || "doctor123";
const PATIENT_USERNAME = process.env.PATIENT_USERNAME || "patient";
const PATIENT_PASSWORD = process.env.PATIENT_PASSWORD || "patient123";
const SUPPORTED_SITE_ROLES = ["patient", "doctor", "admin"];
const PASSWORD_RESET_TTL_MS = 10 * 60 * 1000;
const ROLE_LABELS = {
    patient: "Patient",
    doctor: "Doctor",
    admin: "Admin",
};
const ROLE_LOGIN_PATHS = {
    patient: "/patient/login",
    doctor: "/doctor/login",
    admin: "/admin/login",
};
const ROLE_RESET_PATHS = {
    patient: "/forgot-password/patient",
    doctor: "/forgot-password/doctor",
    admin: "/forgot-password/admin",
};
const ROLE_EMAILS = {
    patient: String(process.env.PATIENT_EMAIL || "").trim(),
    doctor: String(process.env.DOCTOR_EMAIL || "").trim(),
    admin: String(process.env.ADMIN_EMAIL || "").trim(),
};
const ROLE_DASHBOARD_PATHS = {
    patient: "/patient/dashboard",
    doctor: "/doctor/dashboard",
    admin: "/admin/dashboard",
};
const ROLE_LOGIN_VIEWS = {
    patient: "patient/login",
    doctor: "doctor/login",
    admin: "admin/login",
};
const credentials = {
    admin: {
        username: ADMIN_USERNAME,
        password: ADMIN_PASSWORD,
    },
    doctor: {
        username: DOCTOR_USERNAME,
        password: DOCTOR_PASSWORD,
    },
    patient: {
        username: PATIENT_USERNAME,
        password: PATIENT_PASSWORD,
    },
};
const services = Array.isArray(siteContent.services) ? siteContent.services : [];
const DOCTOR_SPECIALIZATIONS = services.map((item) => item.title).filter(Boolean).length > 0
    ? services.map((item) => item.title).filter(Boolean)
    : ["Cardiology", "Neurology", "Orthopedics", "Pediatrics", "Dentistry", "Dermatology"];
const mailTransport = createMailTransport();

function normalizeRole(role) {
    return String(role || "").toLowerCase().trim();
}

function getRoleLabel(role) {
    return ROLE_LABELS[role] || "User";
}

function getLoginFormView(role) {
    return ROLE_LOGIN_VIEWS[role] || "site/login";
}

function getLoginPath(role) {
    return ROLE_LOGIN_PATHS[role] || "/site/login";
}

function getDashboardPath(role) {
    return ROLE_DASHBOARD_PATHS[role] || "/home";
}

function getResetPath(role) {
    return ROLE_RESET_PATHS[role] || "/site/login";
}

function getRoleEmail(role) {
    return ROLE_EMAILS[role] || "";
}

function maskEmail(email) {
    const value = String(email || "").trim();

    if (!value || !value.includes("@")) {
        return "";
    }

    const parts = value.split("@");
    const localPart = parts[0];
    const domainPart = parts.slice(1).join("@");

    if (localPart.length <= 2) {
        return `${localPart[0] || "*"}***@${domainPart}`;
    }

    return `${localPart[0]}***${localPart[localPart.length - 1]}@${domainPart}`;
}

function isValidDateValue(dateValue) {
    return dateValue instanceof Date && !Number.isNaN(dateValue.getTime());
}

function formatDateLabel(dateValue, options = {}) {
    const date = dateValue instanceof Date ? dateValue : new Date(dateValue);

    if (!isValidDateValue(date)) {
        return options.fallback || "Not scheduled";
    }

    return new Intl.DateTimeFormat("en-IN", {
        weekday: options.weekday || undefined,
        day: "2-digit",
        month: options.month || "short",
        year: options.year === false ? undefined : "numeric",
    }).format(date);
}

function formatTimeLabel(timeValue) {
    if (typeof timeValue !== "string" || !timeValue.includes(":")) {
        return timeValue || "--:--";
    }

    const [hourPart, minutePart] = timeValue.split(":");
    const hour = Number.parseInt(hourPart, 10);
    const minute = Number.parseInt(minutePart, 10);

    if (Number.isNaN(hour) || Number.isNaN(minute)) {
        return timeValue;
    }

    const suffix = hour >= 12 ? "PM" : "AM";
    const normalizedHour = hour % 12 === 0 ? 12 : hour % 12;
    const minuteText = minute < 10 ? `0${minute}` : String(minute);

    return `${normalizedHour}:${minuteText} ${suffix}`;
}

function getNextRegularCheckupDate(patientDoc, appointmentDoc) {
    const patientCheckup = patientDoc && patientDoc.nextRegularCheckupDate ? new Date(patientDoc.nextRegularCheckupDate) : null;
    if (isValidDateValue(patientCheckup)) {
        return patientCheckup;
    }

    const appointmentDate = appointmentDoc && appointmentDoc.appointmentDate ? new Date(appointmentDoc.appointmentDate) : null;
    if (isValidDateValue(appointmentDate)) {
        return appointmentDate;
    }

    const fallbackDate = new Date();
    fallbackDate.setDate(fallbackDate.getDate() + 30);
    return fallbackDate;
}

function getMedicalHistorySummary(patientDoc) {
    const history = Array.isArray(patientDoc && patientDoc.medicalHistory) ? [...patientDoc.medicalHistory] : [];
    const allergies = Array.isArray(patientDoc && patientDoc.allergies) ? patientDoc.allergies.filter(Boolean) : [];

    history.sort((a, b) => {
        const aDate = a && a.diagnosedDate ? new Date(a.diagnosedDate).getTime() : 0;
        const bDate = b && b.diagnosedDate ? new Date(b.diagnosedDate).getTime() : 0;
        return bDate - aDate;
    });

    return {
        conditions: history.slice(0, 4).map((item) => ({
            condition: item.condition || "Condition",
            diagnosedDate: isValidDateValue(new Date(item.diagnosedDate)) ? new Date(item.diagnosedDate) : null,
            status: item.status || "active",
        })),
        allergies,
        conditionCount: history.length,
        allergyCount: allergies.length,
    };
}

function getDaysUntilDate(targetDate) {
    if (!isValidDateValue(targetDate)) {
        return null;
    }

    const now = new Date();
    const millisecondsPerDay = 24 * 60 * 60 * 1000;
    const diff = targetDate.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round(diff / millisecondsPerDay));
}

function buildLiveMatchData(patientDoc, appointmentDoc) {
    const specialization = String((appointmentDoc && appointmentDoc.specialization) || (patientDoc && (patientDoc.preferredDepartment || patientDoc.preferredSpecialization)) || "General Medicine").trim();
    const doctorName = String((appointmentDoc && appointmentDoc.doctorName) || (patientDoc && patientDoc.preferredDoctor) || "Available specialist").trim();
    const appointmentStatus = String((appointmentDoc && appointmentDoc.status) || "pending").toLowerCase();
    const appointmentTime = appointmentDoc && appointmentDoc.appointmentTime ? formatTimeLabel(appointmentDoc.appointmentTime) : "--:--";
    const appointmentDate = appointmentDoc && appointmentDoc.appointmentDate ? new Date(appointmentDoc.appointmentDate) : null;
    const daysAway = getDaysUntilDate(appointmentDate);

    let score = 86;
    if (appointmentStatus === "confirmed") {
        score += 8;
    } else if (appointmentStatus === "pending") {
        score += 4;
    }

    if (typeof daysAway === "number") {
        score += daysAway <= 3 ? 4 : daysAway <= 7 ? 2 : 0;
    }

    score = Math.min(99, score);

    return {
        specialization,
        doctorName,
        appointmentStatus,
        appointmentTime,
        appointmentDate: appointmentDate,
        daysAway,
        score,
        updatedAt: new Date(),
    };
}

const SYMPTOM_FIELD_RULES = [
    {
        field: "Cardiology",
        label: "Cardiology",
        keywords: ["chest pain", "heart", "palpitation", "breathlessness", "bp", "blood pressure", "hypertension", "cardio"],
    },
    {
        field: "Neurology",
        label: "Neurology",
        keywords: ["headache", "migraine", "seizure", "numbness", "dizziness", "vertigo", "stroke", "tremor", "nerve"],
    },
    {
        field: "Orthopedics",
        label: "Orthopedics",
        keywords: ["joint", "bone", "fracture", "knee", "back pain", "shoulder", "sprain", "swelling", "arthritis"],
    },
    {
        field: "Dermatology",
        label: "Dermatology",
        keywords: ["rash", "skin", "itching", "acne", "allergy", "hives", "eczema", "psoriasis"],
    },
    {
        field: "Pediatrics",
        label: "Pediatrics",
        keywords: ["child", "baby", "fever", "cough", "cold", "vaccination", "pediatric"],
    },
    {
        field: "Ophthalmology",
        label: "Ophthalmology",
        keywords: ["eye", "vision", "blurry", "sight", "watering", "red eye", "specs"],
    },
    {
        field: "Dentistry",
        label: "Dentistry",
        keywords: ["tooth", "gum", "dental", "mouth", "cavity", "jaw", "teeth"],
    },
];

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function analyzeSymptoms(symptomText) {
    const normalizedText = normalizeText(symptomText);
    const tokens = normalizedText ? normalizedText.split(" ") : [];
    const matchedRules = SYMPTOM_FIELD_RULES.map((rule) => {
        const matches = rule.keywords.filter((keyword) => normalizedText.includes(keyword));
        const score = matches.length * 3 + rule.keywords.filter((keyword) => tokens.includes(keyword)).length * 2;
        return {
            field: rule.field,
            label: rule.label,
            matches,
            score,
        };
    }).filter((item) => item.score > 0);

    matchedRules.sort((a, b) => b.score - a.score);

    const topMatch = matchedRules[0] || {
        field: "General Medicine",
        label: "General Medicine",
        matches: [],
        score: 1,
    };

    const urgencyKeywords = ["severe", "emergency", "urgent", "sudden", "intense", "chest pain", "breathless", "unconscious"];
    const urgencyScore = urgencyKeywords.filter((keyword) => normalizedText.includes(keyword)).length;
    const urgency = urgencyScore >= 2 ? "urgent" : urgencyScore === 1 ? "high" : "normal";

    return {
        field: topMatch.field,
        fieldLabel: topMatch.label,
        matches: topMatch.matches,
        urgency,
        confidence: Math.min(99, 58 + topMatch.score * 7),
        keywords: tokens.slice(0, 12),
    };
}

function scoreDoctorMatch(doctor, triage) {
    const specialization = normalizeText(doctor.specialization || doctor.department || doctor.fullName);
    const field = normalizeText(triage.field);
    const fieldMatch = specialization.includes(field) || field.includes(specialization) ? 6 : 0;
    const departmentMatch = normalizeText(doctor.department || "").includes(field) ? 4 : 0;
    const ratingValue = Number(doctor.rating || 0);
    const experienceValue = Number(doctor.experience || 0);
    const availabilityBonus = doctor.status === "active" ? 3 : 0;

    return fieldMatch + departmentMatch + (Number.isFinite(ratingValue) ? ratingValue : 0) + Math.min(4, Math.floor(experienceValue / 5)) + availabilityBonus;
}

function buildDoctorSuggestions(doctorDocs, triage, fallbackSpecializations = []) {
    const list = Array.isArray(doctorDocs) ? doctorDocs.slice() : [];
    const activeDoctors = list.filter((doctor) => normalizeText(doctor.status || "active") !== "inactive");

    const ranked = activeDoctors
        .map((doctor) => ({
            doctor,
            score: scoreDoctorMatch(doctor, triage),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map(({ doctor, score }) => ({
            doctorName: doctor.fullName || doctor.username || "Specialist",
            specialization: doctor.specialization || doctor.department || triage.field,
            hospital: doctor.hospital || "Hospital",
            experience: doctor.experience ? `${doctor.experience} yrs` : "Experience n/a",
            rating: doctor.rating ? Number(doctor.rating).toFixed(1) : "4.5",
            fee: doctor.consultationFee ? `Rs. ${doctor.consultationFee}` : "Fee available on request",
            score: Math.min(99, 60 + score * 4),
        }));

    if (ranked.length) {
        return ranked;
    }

    return fallbackSpecializations.slice(0, 4).map((specialization, index) => ({
        doctorName: `Dr. ${specialization} Specialist ${index + 1}`,
        specialization,
        hospital: "Hospital Network",
        experience: `${8 + index} yrs`,
        rating: (4.6 + index * 0.1).toFixed(1),
        fee: "Fee available on request",
        score: 78 - index * 4,
    }));
}

function createMailTransport() {
    if (String(process.env.SMTP_URL || "").trim()) {
        return nodemailer.createTransport(process.env.SMTP_URL);
    }

    const host = String(process.env.SMTP_HOST || "").trim();
    const user = String(process.env.SMTP_USER || "").trim();
    const pass = String(process.env.SMTP_PASS || "").trim();
    const port = Number(process.env.SMTP_PORT || 587);

    if (!host || !user || !pass) {
        return null;
    }

    return nodemailer.createTransport({
        host,
        port,
        secure: String(process.env.SMTP_SECURE || "").toLowerCase() === "true" || port === 465,
        auth: {
            user,
            pass,
        },
    });
}

async function sendOtpEmail({ role, toEmail, otpCode, username }) {
    if (!mailTransport) {
        throw new Error("SMTP is not configured. Set SMTP_URL or SMTP_HOST/SMTP_USER/SMTP_PASS.");
    }

    const fromAddress = String(process.env.MAIL_FROM || process.env.SMTP_USER || "no-reply@hospitalappointmentoptimizer.local").trim();
    const roleLabel = getRoleLabel(role);

    await mailTransport.sendMail({
        from: fromAddress,
        to: toEmail,
        subject: `${roleLabel} password reset OTP`,
        text: `Your ${roleLabel.toLowerCase()} password reset OTP is ${otpCode}. It expires in 10 minutes. Username: ${username}.`,
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #0f172a;">
                <h2 style="margin: 0 0 12px;">${roleLabel} password reset OTP</h2>
                <p style="margin: 0 0 12px;">Use this one-time code to reset the password for username <strong>${username}</strong>.</p>
                <div style="display:inline-block; padding:12px 16px; border-radius:10px; background:#e2f8ee; font-size:24px; font-weight:700; letter-spacing:0.24em;">${otpCode}</div>
                <p style="margin: 12px 0 0;">This code expires in 10 minutes.</p>
            </div>
        `,
    });
}

function renderLoginView(res, view, statusCode, payload) {
    return res.status(statusCode).render(view, payload);
}

function renderRoleLoginError(res, role, statusCode, errorMessage, formData, extra = {}) {
    const payload = {
        pageTitle: extra.pageTitle || `${getRoleLabel(role)} Login`,
        errorMessage,
        formData,
    };

    if (role === "doctor") {
        payload.specializations = DOCTOR_SPECIALIZATIONS;
    }

    return renderLoginView(res, getLoginFormView(role), statusCode, payload);
}

function renderSiteLoginError(res, statusCode, errorMessage, formData) {
    return renderLoginView(res, "site/login", statusCode, {
        pageTitle: "Get Started",
        errorMessage,
        specializations: DOCTOR_SPECIALIZATIONS,
        formData,
    });
}

function isValidCredentials(role, username, password) {
    return credentials[role] && credentials[role].username === username && credentials[role].password === password;
}

function updateCredentials(role, newPassword) {
    if (!credentials[role]) {
        return;
    }

    credentials[role].password = newPassword;
}

function generateOtp() {
    return String(crypto.randomInt(100000, 1000000));
}

function renderPasswordResetRequest(res, role, payload = {}) {
    const normalizedRole = normalizeRole(role);

    if (!SUPPORTED_SITE_ROLES.includes(normalizedRole)) {
        return res.redirect("/site/login");
    }

    return res.status(payload.statusCode || 200).render("password-reset", {
        pageTitle: `${getRoleLabel(normalizedRole)} Password Reset`,
        role: normalizedRole,
        roleLabel: getRoleLabel(normalizedRole),
        loginPath: getLoginPath(normalizedRole),
        resetPath: getResetPath(normalizedRole),
        errorMessage: payload.errorMessage || null,
        step: payload.step || "request",
        formData: payload.formData || {
            username: "",
            email: "",
            otp: "",
            newPassword: "",
            confirmPassword: "",
        },
        emailHint: payload.emailHint || "",
        otpExpiresInMinutes: 10,
    });
}

function clearPasswordReset(req) {
    delete req.session.passwordReset;
}

function getPasswordResetSession(req) {
    return req.session.passwordReset || null;
}

function ensureAdmin(req, res, next) {
    if (req.session && req.session.adminAuthenticated) {
        return next();
    }

    return res.redirect("/admin/login");
}

function ensureDoctor(req, res, next) {
    if (req.session && req.session.doctorAuthenticated) {
        return next();
    }

    return res.redirect("/doctor/login");
}

function ensurePatient(req, res, next) {
    if (req.session && req.session.patientAuthenticated) {
        return next();
    }

    return res.redirect("/patient/login");
}

router.use(async (req, res, next) => {
    try {
        res.locals.site = await siteContent.getSiteContent();
    } catch (error) {
        res.locals.site = siteContent.getDefaults();
    }
    next();
});

router.get("/", (req, res) => {
    res.render("welcome", {
        pageTitle: "Welcome Back",
    });
});

router.get("/home", (req, res) => {
    res.render("index");
});

router.get("/service", (req, res) => {
    res.render("service");
});

router.get("/contact", (req, res) => {
    res.render("contact");
});

router.get("/about", (req, res) => {
    res.render("about");
});

router.get("/site/login", (req, res) => {
    return res.render("site/login", {
        pageTitle: "Get Started",
        errorMessage: null,
        specializations: DOCTOR_SPECIALIZATIONS,
        formData: {
            username: "",
            role: "patient",
            specialization: "",
        },
    });
});

router.post("/site/login", (req, res) => {
    const { username, password, role, specialization } = req.body;
    const trimmedUsername = String(username || "").trim();
    const submittedPassword = String(password || "");
    const selectedRole = normalizeRole(role) || "patient";
    const selectedSpecialization = String(specialization || "").trim();

    if (!SUPPORTED_SITE_ROLES.includes(selectedRole)) {
        return renderSiteLoginError(res, 400, "Select a valid role to continue.", {
            username: trimmedUsername,
            role: "patient",
            specialization: selectedSpecialization,
        });
    }

    if (selectedRole === "admin") {
        if (isValidCredentials("admin", trimmedUsername, submittedPassword)) {
            req.session.adminAuthenticated = true;
            req.session.adminUser = trimmedUsername;
            return res.redirect(getDashboardPath("admin"));
        }
    }

    if (selectedRole === "doctor") {
        if (!DOCTOR_SPECIALIZATIONS.includes(selectedSpecialization)) {
            return renderSiteLoginError(res, 400, "Select a doctor specialization to continue.", {
                username: trimmedUsername,
                role: selectedRole,
                specialization: selectedSpecialization,
            });
        }

        if (isValidCredentials("doctor", trimmedUsername, submittedPassword)) {
            req.session.doctorAuthenticated = true;
            req.session.doctorUser = trimmedUsername;
            req.session.doctorSpecialization = selectedSpecialization;
            return res.redirect(getDashboardPath("doctor"));
        }
    }

    if (selectedRole === "patient") {
        if (isValidCredentials("patient", trimmedUsername, submittedPassword)) {
            req.session.patientAuthenticated = true;
            req.session.patientUser = trimmedUsername;
            return res.redirect(getDashboardPath("patient"));
        }
    }

    return renderSiteLoginError(res, 401, "Invalid credentials for the selected role.", {
        username: trimmedUsername,
        role: selectedRole,
        specialization: selectedSpecialization,
    });
});

router.get("/forgot-password", (req, res) => {
    return res.redirect("/forgot-password/patient");
});

router.get("/forgot-password/:role", (req, res) => {
    const role = normalizeRole(req.params.role);

    return renderPasswordResetRequest(res, role);
});

router.post("/forgot-password/:role", async (req, res) => {
    const role = normalizeRole(req.params.role);

    if (!SUPPORTED_SITE_ROLES.includes(role)) {
        return res.redirect("/site/login");
    }

    const trimmedUsername = String(req.body.username || "").trim();
    const trimmedEmail = String(req.body.email || "").trim().toLowerCase();
    const configuredEmail = getRoleEmail(role).toLowerCase();

    if (!trimmedUsername) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "Enter your username to request an OTP.",
            formData: { username: "", email: trimmedEmail },
        });
    }

    if (!configuredEmail) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 500,
            errorMessage: `No recovery email is configured for the ${getRoleLabel(role).toLowerCase()} account.`,
            formData: { username: trimmedUsername, email: trimmedEmail },
        });
    }

    if (credentials[role].username !== trimmedUsername) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 401,
            errorMessage: "We could not find that username for the selected role.",
            formData: { username: trimmedUsername, email: trimmedEmail },
        });
    }

    if (!trimmedEmail) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "Enter the registered email address for this account.",
            formData: { username: trimmedUsername, email: "" },
        });
    }

    if (trimmedEmail !== configuredEmail) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 401,
            errorMessage: "The email address does not match the configured account email.",
            formData: { username: trimmedUsername, email: trimmedEmail },
        });
    }

    const otpCode = generateOtp();

    try {
        await sendOtpEmail({
            role,
            toEmail: configuredEmail,
            username: trimmedUsername,
            otpCode,
        });
    } catch (error) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 500,
            errorMessage: error.message || "Unable to send the OTP email.",
            formData: { username: trimmedUsername, email: trimmedEmail },
        });
    }

    req.session.passwordReset = {
        role,
        username: trimmedUsername,
        email: configuredEmail,
        otpCode,
        expiresAt: Date.now() + PASSWORD_RESET_TTL_MS,
    };

    return renderPasswordResetRequest(res, role, {
        step: "verify",
        formData: {
            username: trimmedUsername,
            email: configuredEmail,
            otp: "",
            newPassword: "",
            confirmPassword: "",
        },
        emailHint: maskEmail(configuredEmail),
    });
});

router.post("/forgot-password/:role/verify", (req, res) => {
    const role = normalizeRole(req.params.role);

    if (!SUPPORTED_SITE_ROLES.includes(role)) {
        return res.redirect("/site/login");
    }

    const resetSession = getPasswordResetSession(req);

    if (!resetSession || resetSession.role !== role) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "Your OTP session expired. Request a fresh code.",
        });
    }

    if (Date.now() > resetSession.expiresAt) {
        clearPasswordReset(req);
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "Your OTP expired. Request a new code.",
        });
    }

    const trimmedUsername = String(req.body.username || "").trim();
    const trimmedEmail = String(req.body.email || "").trim().toLowerCase();
    const submittedOtp = String(req.body.otp || "").trim();
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (trimmedUsername !== resetSession.username) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "The username no longer matches the OTP request.",
            step: "verify",
            formData: {
                username: resetSession.username,
                email: resetSession.email,
                otp: submittedOtp,
                newPassword,
                confirmPassword,
            },
            emailHint: maskEmail(resetSession.email),
        });
    }

    if (trimmedEmail !== resetSession.email) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "The email address no longer matches the OTP request.",
            step: "verify",
            formData: {
                username: resetSession.username,
                email: resetSession.email,
                otp: submittedOtp,
                newPassword,
                confirmPassword,
            },
            emailHint: maskEmail(resetSession.email),
        });
    }

    if (submittedOtp !== resetSession.otpCode) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 401,
            errorMessage: "The OTP code is incorrect.",
            step: "verify",
            formData: {
                username: resetSession.username,
                email: resetSession.email,
                otp: submittedOtp,
                newPassword,
                confirmPassword,
            },
            emailHint: maskEmail(resetSession.email),
        });
    }

    if (newPassword.length < 6) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "Choose a password with at least 6 characters.",
            step: "verify",
            formData: {
                username: resetSession.username,
                email: resetSession.email,
                otp: submittedOtp,
                newPassword,
                confirmPassword,
            },
            emailHint: maskEmail(resetSession.email),
        });
    }

    if (newPassword !== confirmPassword) {
        return renderPasswordResetRequest(res, role, {
            statusCode: 400,
            errorMessage: "The new password and confirmation do not match.",
            step: "verify",
            formData: {
                username: resetSession.username,
                email: resetSession.email,
                otp: submittedOtp,
                newPassword,
                confirmPassword,
            },
            emailHint: maskEmail(resetSession.email),
        });
    }

    updateCredentials(role, newPassword);
    clearPasswordReset(req);

    return res.render("password-reset-success", {
        pageTitle: `${getRoleLabel(role)} Password Updated`,
        role,
        roleLabel: getRoleLabel(role),
        username: resetSession.username,
        loginPath: getLoginPath(role),
    });
});

router.get("/api/site-content", (req, res) => {
    res.json(siteContent);
});

router.get("/admin", (req, res) => {
    if (req.session && req.session.adminAuthenticated) {
        return res.redirect("/admin/dashboard");
    }

    return res.redirect("/admin/login");
});

router.get("/admin/login", (req, res) => {
    if (req.session && req.session.adminAuthenticated) {
        return res.redirect(getDashboardPath("admin"));
    }

    res.render("admin/login", {
        pageTitle: "Admin Login",
        errorMessage: null,
        formData: { username: "" },
    });
});

router.post("/admin/login", (req, res) => {
    const { username, password } = req.body;
    const trimmedUsername = String(username || "").trim();
    const submittedPassword = String(password || "");

    if (isValidCredentials("admin", trimmedUsername, submittedPassword)) {
        req.session.adminAuthenticated = true;
        req.session.adminUser = trimmedUsername;
        return res.redirect(getDashboardPath("admin"));
    }

    return res.status(401).render("admin/login", {
        pageTitle: "Admin Login",
        errorMessage: "Invalid admin credentials. Try again.",
        formData: { username: trimmedUsername },
    });
});

router.get("/admin/dashboard", ensureAdmin, (req, res) => {
    res.render("admin/dashboard", {
        pageTitle: "Admin Dashboard",
        adminUser: req.session.adminUser || "admin",
    });
});

router.post("/admin/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect(getLoginPath("admin"));
    });
});

router.get("/doctor", (req, res) => {
    if (req.session && req.session.doctorAuthenticated) {
        return res.redirect("/doctor/dashboard");
    }

    return res.redirect("/doctor/login");
});

router.get("/doctor/login", (req, res) => {
    if (req.session && req.session.doctorAuthenticated) {
        return res.redirect(getDashboardPath("doctor"));
    }

    return res.render("doctor/login", {
        pageTitle: "Doctor Login",
        errorMessage: null,
        specializations: DOCTOR_SPECIALIZATIONS,
        formData: {
            username: "",
            specialization: "",
        },
    });
});

router.post("/doctor/login", (req, res) => {
    const { username, password, specialization } = req.body;
    const trimmedUsername = String(username || "").trim();
    const submittedPassword = String(password || "");
    const selectedSpecialization = String(specialization || "").trim();

    if (!DOCTOR_SPECIALIZATIONS.includes(selectedSpecialization)) {
        return res.status(400).render("doctor/login", {
            pageTitle: "Doctor Login",
            errorMessage: "Please select your specialization.",
            specializations: DOCTOR_SPECIALIZATIONS,
            formData: {
                username: trimmedUsername,
                specialization: selectedSpecialization,
            },
        });
    }

    if (isValidCredentials("doctor", trimmedUsername, submittedPassword)) {
        req.session.doctorAuthenticated = true;
        req.session.doctorUser = trimmedUsername;
        req.session.doctorSpecialization = selectedSpecialization;
        return res.redirect(getDashboardPath("doctor"));
    }

    return res.status(401).render("doctor/login", {
        pageTitle: "Doctor Login",
        errorMessage: "Invalid doctor credentials. Try again.",
        specializations: DOCTOR_SPECIALIZATIONS,
        formData: {
            username: trimmedUsername,
            specialization: selectedSpecialization,
        },
    });
});

router.get("/doctor/dashboard", ensureDoctor, (req, res) => {
    return res.render("doctor/dashboard", {
        pageTitle: "Doctor Dashboard",
        doctorUser: req.session.doctorUser || "doctor",
        doctorSpecialization: req.session.doctorSpecialization || "General Medicine",
    });
});

router.post("/doctor/logout", (req, res) => {
    req.session.doctorAuthenticated = false;
    req.session.doctorUser = null;
    req.session.doctorSpecialization = null;
    return res.redirect(getLoginPath("doctor"));
});

router.get("/patient", (req, res) => {
    if (req.session && req.session.patientAuthenticated) {
        return res.redirect("/patient/dashboard");
    }

    return res.redirect("/patient/login");
});

router.get("/patient/login", (req, res) => {
    if (req.session && req.session.patientAuthenticated) {
        return res.redirect(getDashboardPath("patient"));
    }

    return res.render("patient/login", {
        pageTitle: "Patient Login",
        errorMessage: null,
        formData: { username: "" },
    });
});

router.post("/patient/login", (req, res) => {
    const { username, password } = req.body;
    const trimmedUsername = String(username || "").trim();
    const submittedPassword = String(password || "");

    if (isValidCredentials("patient", trimmedUsername, submittedPassword)) {
        req.session.patientAuthenticated = true;
        req.session.patientUser = trimmedUsername;
        return res.redirect(getDashboardPath("patient"));
    }

    return res.status(401).render("patient/login", {
        pageTitle: "Patient Login",
        errorMessage: "Invalid patient credentials. Try again.",
        formData: { username: trimmedUsername },
    });
});

router.get("/patient/dashboard", ensurePatient, (req, res) => {
    return Promise.all([
        Patient.findOne({ username: req.session.patientUser || "" }).lean(),
        Appointment.find({
            $or: [
                { patientName: req.session.patientUser || "" },
                { patientId: req.session.patientUser || "" },
            ],
            status: { $in: ["confirmed", "pending"] },
        })
            .sort({ appointmentDate: 1, createdAt: 1 })
            .lean(),
    ])
        .then(([patientDoc, appointments]) => {
            const patientProfile = patientDoc || {
                username: req.session.patientUser || "patient",
                fullName: req.session.patientUser || "Patient",
                email: "",
                phone: "",
                bloodGroup: "Unknown",
                preferredHospital: "Your preferred hospital",
                preferredDepartment: "General Medicine",
                preferredDoctor: "",
                insuranceProvider: "",
                medicalHistory: [],
                allergies: [],
                nextRegularCheckupDate: null,
                careNotes: "",
            };

            const nextAppointment = Array.isArray(appointments) && appointments.length ? appointments[0] : null;
            const medicalSummary = getMedicalHistorySummary(patientProfile);
            const nextRegularCheckupDate = getNextRegularCheckupDate(patientProfile, nextAppointment);
            const liveMatch = buildLiveMatchData(patientProfile, nextAppointment);
            const triageSession = req.session.patientTriage || null;

            const triageData = triageSession
                ? {
                      symptoms: triageSession.symptoms || "",
                      field: triageSession.field || "General Medicine",
                      fieldLabel: triageSession.fieldLabel || "General Medicine",
                      urgency: triageSession.urgency || "normal",
                      confidence: triageSession.confidence || 0,
                      keywords: Array.isArray(triageSession.keywords) ? triageSession.keywords : [],
                      suggestions: Array.isArray(triageSession.suggestions) ? triageSession.suggestions : [],
                      createdAt: triageSession.createdAt ? new Date(triageSession.createdAt) : new Date(),
                  }
                : null;

            return res.render("patient/dashboard", {
                pageTitle: "Patient Dashboard",
                patientUser: req.session.patientUser || "patient",
                patientProfile,
                medicalSummary,
                nextAppointment,
                nextRegularCheckupDate,
                nextRegularCheckupLabel: formatDateLabel(nextRegularCheckupDate, { weekday: "short" }),
                nextRegularCheckupFullLabel: formatDateLabel(nextRegularCheckupDate, { weekday: "short" }),
                nextAppointmentLabel: nextAppointment && nextAppointment.appointmentDate
                    ? formatDateLabel(new Date(nextAppointment.appointmentDate), { weekday: "short" })
                    : "No appointment scheduled",
                nextAppointmentTimeLabel: nextAppointment ? formatTimeLabel(nextAppointment.appointmentTime) : "--:--",
                liveMatch,
                triageData,
                symptomInput: triageData ? triageData.symptoms : "",
            });
        })
        .catch((error) => {
            console.error("Error loading patient dashboard:", error.message);

            return res.render("patient/dashboard", {
                pageTitle: "Patient Dashboard",
                patientUser: req.session.patientUser || "patient",
                patientProfile: {
                    username: req.session.patientUser || "patient",
                    fullName: req.session.patientUser || "Patient",
                    email: "",
                    phone: "",
                    bloodGroup: "Unknown",
                    preferredHospital: "Your preferred hospital",
                    preferredDepartment: "General Medicine",
                    preferredDoctor: "",
                    insuranceProvider: "",
                    medicalHistory: [],
                    allergies: [],
                    nextRegularCheckupDate: null,
                    careNotes: "",
                },
                medicalSummary: {
                    conditions: [],
                    allergies: [],
                    conditionCount: 0,
                    allergyCount: 0,
                },
                nextAppointment: null,
                nextRegularCheckupDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                nextRegularCheckupLabel: "In 30 days",
                nextRegularCheckupFullLabel: "In 30 days",
                nextAppointmentLabel: "No appointment scheduled",
                nextAppointmentTimeLabel: "--:--",
                liveMatch: {
                    specialization: "General Medicine",
                    doctorName: "Available specialist",
                    appointmentStatus: "pending",
                    appointmentTime: "--:--",
                    daysAway: null,
                    score: 88,
                    updatedAt: new Date(),
                },
                triageData: null,
                symptomInput: "",
            });
        });
});

router.post("/patient/symptom-triage", ensurePatient, async (req, res) => {
    const symptomText = String(req.body.symptoms || req.body.symptomText || "").trim();

    if (!symptomText) {
        req.session.patientTriage = null;
        return res.redirect("/patient/dashboard#symptom-triage");
    }

    const patientDoc = await Patient.findOne({ username: req.session.patientUser || "" }).lean();
    const triage = analyzeSymptoms(symptomText);
    const doctorDocs = await Doctor.find({ status: { $in: ["active", "on-leave"] } })
        .sort({ rating: -1, experience: -1, createdAt: 1 })
        .lean();

    const suggestions = buildDoctorSuggestions(doctorDocs, triage, DOCTOR_SPECIALIZATIONS);

    req.session.patientTriage = {
        symptoms: symptomText,
        field: triage.field,
        fieldLabel: triage.fieldLabel,
        urgency: triage.urgency,
        confidence: triage.confidence,
        keywords: triage.keywords,
        suggestions,
        createdAt: new Date().toISOString(),
        autoAssigned: true,
    };

    if (patientDoc && (!patientDoc.preferredDepartment || normalizeText(patientDoc.preferredDepartment) === "general medicine")) {
        req.session.patientTriage.preferredDepartment = triage.field;
    }

    return res.redirect("/patient/dashboard#symptom-triage");
});

router.post("/patient/logout", (req, res) => {
    req.session.patientAuthenticated = false;
    req.session.patientUser = null;
    req.session.patientTriage = null;
    return res.redirect(getLoginPath("patient"));
});

module.exports = router;