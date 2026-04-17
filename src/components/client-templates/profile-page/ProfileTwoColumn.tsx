"use client";

import { type ProfileViewProps, BANK_LIST } from "./profile-shared";

export function ProfileTwoColumn(p: ProfileViewProps) {
    return (
        <div className="space-y-1 rounded-xl border border-border bg-background px-5 py-2 md:px-8 md:py-4">
            <Section title="기본 정보">
                <Row label="이메일"><span className="text-[14px] text-foreground">{p.profile?.email ?? "-"}</span></Row>
                <Row label="가입일"><span className="text-[14px] text-foreground">{p.profile?.createdAt ? p.formatDate(p.profile.createdAt) : "-"}</span></Row>
                <Row label="이름"><Input value={p.name} onChange={p.setName} /></Row>
                <Row label="연락처"><Input value={p.phone} onChange={p.setPhone} placeholder="010-0000-0000" /></Row>
            </Section>
            <Section title="사업자">
                <Row label="사업자등록번호"><Input value={p.businessNumber} onChange={p.setBusinessNumber} placeholder="000-00-00000" /></Row>
                <Row label="등록증">
                    {p.bizLicenseKey ? (
                        <div className="flex items-center gap-2">
                            <a href={p.fileUrl(p.bizLicenseKey)} target="_blank" rel="noopener noreferrer" className="text-[13px] text-primary hover:underline">보기</a>
                            <button onClick={p.onBizUploadClick} className="text-[13px] text-foreground-secondary hover:text-foreground">변경</button>
                        </div>
                    ) : (
                        <button onClick={p.onBizUploadClick} className="text-[13px] text-primary hover:underline">파일 업로드</button>
                    )}
                </Row>
            </Section>
            <Section title="은행 계좌">
                <Row label="은행">
                    <select value={p.bankName} onChange={(e) => p.setBankName(e.target.value)}
                        className="w-full max-w-xs rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary">
                        <option value="">선택</option>
                        {BANK_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                </Row>
                <Row label="계좌번호"><Input value={p.bankAccount} onChange={p.setBankAccount} /></Row>
                <Row label="예금주"><Input value={p.bankHolder} onChange={p.setBankHolder} /></Row>
            </Section>
        </div>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="border-b border-border-light py-4 last:border-0">
            <h2 className="mb-2 text-[15px] font-semibold text-heading">{title}</h2>
            <div className="space-y-2">{children}</div>
        </div>
    );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="grid grid-cols-1 items-center gap-2 md:grid-cols-[180px_1fr]">
            <span className="text-[13px] text-foreground-secondary">{label}</span>
            <div>{children}</div>
        </div>
    );
}

function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
    return (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
            className="w-full max-w-md rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary" />
    );
}
