"use client";

import { type ProfileViewProps, BANK_LIST } from "./profile-shared";

export function ProfileMinimal(p: ProfileViewProps) {
    return (
        <div className="mx-auto max-w-xl space-y-4">
            <Field label="이메일">
                <p className="text-[14px] text-foreground">{p.profile?.email ?? "-"}</p>
            </Field>
            <Field label="이름">
                <input type="text" value={p.name} onChange={(e) => p.setName(e.target.value)} className="input-line" />
            </Field>
            <Field label="연락처">
                <input type="text" value={p.phone} onChange={(e) => p.setPhone(e.target.value)} placeholder="010-0000-0000" className="input-line" />
            </Field>
            <Field label="사업자등록번호">
                <input type="text" value={p.businessNumber} onChange={(e) => p.setBusinessNumber(e.target.value)} placeholder="000-00-00000" className="input-line" />
            </Field>
            <Field label="사업자등록증">
                {p.bizLicenseKey ? (
                    <div className="flex items-center gap-3 text-[13px]">
                        <a href={p.fileUrl(p.bizLicenseKey)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">등록증 보기</a>
                        <button onClick={p.onBizUploadClick} className="text-foreground-secondary hover:text-foreground">변경</button>
                    </div>
                ) : (
                    <button onClick={p.onBizUploadClick} className="text-[13px] text-primary hover:underline">파일 업로드</button>
                )}
            </Field>
            <Field label="은행">
                <select value={p.bankName} onChange={(e) => p.setBankName(e.target.value)} className="input-line">
                    <option value="">선택</option>
                    {BANK_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
            </Field>
            <Field label="계좌번호">
                <input type="text" value={p.bankAccount} onChange={(e) => p.setBankAccount(e.target.value)} className="input-line" />
            </Field>
            <Field label="예금주">
                <input type="text" value={p.bankHolder} onChange={(e) => p.setBankHolder(e.target.value)} className="input-line" />
            </Field>

            <style jsx>{`
                .input-line {
                    width: 100%;
                    border: none;
                    border-bottom: 1px solid var(--color-border);
                    padding: 0.4rem 0;
                    font-size: 14px;
                    background: transparent;
                    color: var(--color-foreground);
                    outline: none;
                }
                .input-line:focus { border-color: var(--color-primary); }
            `}</style>
        </div>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <label className="mb-1 block text-[12px] uppercase tracking-wide text-muted">{label}</label>
            {children}
        </div>
    );
}
