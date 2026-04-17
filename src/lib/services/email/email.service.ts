import { emailSendLogs } from "@/lib/db/schema/auth";
import type { Database } from "@/lib/db";
import { sendEmail } from "@/lib/utils/ncp-mailer";

const SENDER_ADDRESS = "no-reply@selfmarketing.co.kr";
const SENDER_NAME = "셀프마케팅";

type SendInvitationParams = {
    userId: number;
    email: string;
    name: string;
    token: string;
    appBaseUrl: string;
};

export class EmailService {
    constructor(
        private db: Database,
        private ncpApiKey: string,
        private ncpSecretKey: string,
    ) {}

    async sendInvitationEmail(params: SendInvitationParams): Promise<boolean> {
        const setupUrl = `${params.appBaseUrl}/setup-password?token=${params.token}`;
        const { subject, body } = getInvitationTemplate(params.name, setupUrl);

        const result = await sendEmail({
            senderAddress: SENDER_ADDRESS,
            senderName: SENDER_NAME,
            title: subject,
            body,
            recipientEmail: params.email,
            recipientName: params.name,
            ncpApiKey: this.ncpApiKey,
            ncpSecretKey: this.ncpSecretKey,
        });

        await this.db.insert(emailSendLogs).values({
            userId: params.userId,
            recipientEmail: params.email,
            templateType: "invitation",
            subject,
            ncpRequestId: result.requestId ?? null,
            status: result.success ? "sent" : "failed",
            errorMessage: result.error ?? null,
        });

        return result.success;
    }
}

function getInvitationTemplate(name: string, setupUrl: string) {
    const subject = "[셀프마케팅] 계정 초대 - 비밀번호를 설정해주세요";

    const body = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f4f5f7;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:40px 0;">
<tr><td align="center">
<table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;border:1px solid #e5e7eb;">
  <tr><td style="padding:32px 32px 24px;">
    <h1 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#061b31;">셀프마케팅</h1>
    <p style="margin:0;font-size:14px;color:#6b7280;">계정 초대</p>
  </td></tr>
  <tr><td style="padding:0 32px;">
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:0;">
  </td></tr>
  <tr><td style="padding:24px 32px;">
    <p style="margin:0 0 16px;font-size:15px;color:#1f2937;">안녕하세요, <strong>${name}</strong>님.</p>
    <p style="margin:0 0 24px;font-size:14px;color:#4b5563;line-height:1.6;">
      셀프마케팅 플랫폼에 초대되었습니다.<br>
      아래 버튼을 클릭하여 비밀번호를 설정하고 계정을 활성화해주세요.
    </p>
    <table cellpadding="0" cellspacing="0"><tr><td>
      <a href="${setupUrl}" style="display:inline-block;padding:12px 28px;background:#533afd;color:#ffffff;text-decoration:none;border-radius:6px;font-size:14px;font-weight:600;">
        비밀번호 설정하기
      </a>
    </td></tr></table>
    <p style="margin:24px 0 0;font-size:13px;color:#9ca3af;line-height:1.5;">
      이 링크는 <strong>72시간</strong> 동안 유효합니다.<br>
      본인이 요청하지 않았다면 이 이메일을 무시해주세요.
    </p>
  </td></tr>
  <tr><td style="padding:24px 32px 32px;">
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 16px;">
    <p style="margin:0;font-size:12px;color:#9ca3af;">셀프마케팅 | selfmarketing.co.kr</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

    return { subject, body };
}

export class EmailError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "EmailError";
    }
}
