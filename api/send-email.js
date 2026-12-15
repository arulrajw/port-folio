const { sendResendEmail } = require("./_sendResendEmail");

module.exports = async function handler(req, res) {
    if (req.method === "OPTIONS") {
        res.status(204).end();
        return;
    }

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST, OPTIONS");
        res.status(405).json({ error: "Method not allowed." });
        return;
    }

    let payload = req.body;
    if (typeof payload === "string") {
        try {
            payload = JSON.parse(payload);
        } catch (err) {
            res.status(400).json({ error: "Invalid JSON request body." });
            return;
        }
    }

    const result = await sendResendEmail(payload);
    res.status(result.status).json(result.body);
};
