const { sendResendEmail } = require("../../api/_sendResendEmail");

exports.handler = async function handler(event) {
    const jsonHeaders = { "Content-Type": "application/json" };

    if (event.httpMethod === "OPTIONS") {
        return { statusCode: 204, headers: jsonHeaders, body: "" };
    }

    if (event.httpMethod !== "POST") {
        return {
            statusCode: 405,
            headers: { ...jsonHeaders, Allow: "POST, OPTIONS" },
            body: JSON.stringify({ error: "Method not allowed." })
        };
    }

    let payload = {};
    if (event.body) {
        try {
            const rawBody = event.isBase64Encoded
                ? Buffer.from(event.body, "base64").toString("utf8")
                : event.body;
            payload = JSON.parse(rawBody);
        } catch (err) {
            return {
                statusCode: 400,
                headers: jsonHeaders,
                body: JSON.stringify({ error: "Invalid JSON request body." })
            };
        }
    }

    const result = await sendResendEmail(payload);
    return {
        statusCode: result.status,
        headers: jsonHeaders,
        body: JSON.stringify(result.body)
    };
};
