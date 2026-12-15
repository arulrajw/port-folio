const DEFAULT_RECIPIENT = "arulraj.w2025aids@sece.ac.in";
const DEFAULT_FROM = "Portfolio Contact <onboarding@resend.dev>";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function validatePayload(rawPayload) {
    const payload = rawPayload && typeof rawPayload === "object" ? rawPayload : {};
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const email = typeof payload.email === "string" ? payload.email.trim() : "";
    const subject = typeof payload.subject === "string" ? payload.subject.trim() : "";
    const message = typeof payload.message === "string" ? payload.message.trim() : "";

    if (!name || !email || !subject || !message) {
        return { error: "Please fill in all required fields." };
    }
    if (name.length > 120 || email.length > 254 || subject.length > 200 || message.length > 5000) {
        return { error: "One or more fields exceed the allowed length." };
    }
    if (!EMAIL_REGEX.test(email)) {
        return { error: "Please enter a valid email address." };
    }

    return { data: { name, email, subject, message } };
}

/**
 * Validates a contact submission and sends it via the Resend REST API.
 */
async function sendResendEmail(rawPayload, fetchImpl = fetch) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        return {
            status: 500,
            body: { error: "Email service is not configured on the server (missing RESEND_API_KEY)." }
        };
    }

    const validation = validatePayload(rawPayload);
    if (validation.error) {
        return { status: 400, body: { error: validation.error } };
    }

    const { name, email, subject, message } = validation.data;
    const recipient = process.env.CONTACT_TO_EMAIL || DEFAULT_RECIPIENT;
    const fromAddress = process.env.RESEND_FROM_EMAIL || DEFAULT_FROM;

    const htmlBody = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
            <h2 style="margin-bottom: 12px;">New Portfolio Contact Message</h2>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
            <hr style="border: 0; border-top: 1px solid #cbd5e1; margin: 16px 0;" />
            <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>
    `.trim();

    const textBody = `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`;

    let resendResponse;
    try {
        resendResponse = await fetchImpl("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                from: fromAddress,
                to: [recipient],
                reply_to: email,
                subject: `[Portfolio] ${subject}`,
                html: htmlBody,
                text: textBody
            })
        });
    } catch (err) {
        return {
            status: 502,
            body: { error: "Could not reach email provider. Please try again later." }
        };
    }

    const resendData = await resendResponse.json().catch(() => ({}));
    if (!resendResponse.ok) {
        return {
            status: resendResponse.status >= 500 ? 502 : resendResponse.status,
            body: { error: resendData.message || resendData.error || "Failed to send email." }
        };
    }

    return {
        status: 200,
        body: { ok: true, id: resendData.id || null }
    };
}

module.exports = { sendResendEmail };
