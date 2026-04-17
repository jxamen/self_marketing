/**
 * NCP Cloud Outbound Mailer 유틸리티
 * Web Crypto API 사용 (Cloudflare Workers 호환)
 */

const NCP_MAIL_API = "https://mail.apigw.ntruss.com";
const NCP_MAIL_URI = "/api/v1/mails";

type SendEmailParams = {
    senderAddress: string;
    senderName: string;
    title: string;
    body: string;
    recipientEmail: string;
    recipientName?: string;
    ncpApiKey: string;
    ncpSecretKey: string;
};

type SendEmailResult = {
    success: boolean;
    requestId?: string;
    error?: string;
};

async function generateSignature(
    method: string,
    uri: string,
    timestamp: string,
    accessKey: string,
    secretKey: string,
): Promise<string> {
    const message = `${method} ${uri}\n${timestamp}\n${accessKey}`;
    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secretKey),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
    );

    const signature = await crypto.subtle.sign(
        "HMAC",
        key,
        encoder.encode(message),
    );

    return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

export async function sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
    const timestamp = Date.now().toString();

    const signature = await generateSignature(
        "POST",
        NCP_MAIL_URI,
        timestamp,
        params.ncpApiKey,
        params.ncpSecretKey,
    );

    const body = {
        senderAddress: params.senderAddress,
        senderName: params.senderName,
        title: params.title,
        body: params.body,
        recipients: [
            {
                address: params.recipientEmail,
                name: params.recipientName ?? params.recipientEmail,
                type: "R",
            },
        ],
    };

    try {
        const res = await fetch(`${NCP_MAIL_API}${NCP_MAIL_URI}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-ncp-apigw-timestamp": timestamp,
                "x-ncp-iam-access-key": params.ncpApiKey,
                "x-ncp-apigw-signature-v2": signature,
            },
            body: JSON.stringify(body),
        });

        if (!res.ok) {
            const text = await res.text();
            return { success: false, error: `NCP API ${res.status}: ${text}` };
        }

        const json = await res.json() as { requestId?: string };
        return { success: true, requestId: json.requestId };
    } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
    }
}
