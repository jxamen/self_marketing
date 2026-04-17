"use client";

import { type ProfileViewProps, BANK_LIST } from "./profile-shared";

export function ProfileCardGrid(p: ProfileViewProps) {
    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card title="계정">
                <KV label="이메일" value={p.profile?.email ?? "-"} />
                <KV label="가입일" value={p.profile?.createdAt ? p.formatDate(p.profile.createdAt) : "-"} />
            </Card>
            <Card title="기본 정보">
                <Input label="이름" value={p.name} onChange={p.setName} />
                <Input label="연락처" value={p.phone} onChange={p.setPhone} placeholder="010-0000-0000" />
            </Card>
            <Card title="사업자">
                <Input label="사업자등록번호" value={p.businessNumber} onChange={p.setBusinessNumber} placeholder="000-00-00000" />
                <div>
                    <p className="mb-1.5 text-[13px] text-foreground-secondary">사업자등록증</p>
                    {p.bizLicenseKey ? (
                        <div className="flex items-center gap-2">
                            <a href={p.fileUrl(p.bizLicenseKey)} target="_blank" rel="noopener noreferrer"
                                className="rounded-lg border border-border px-3 py-1.5 text-[13px] text-primary hover:bg-primary/5">보기</a>
                            <button onClick={p.onBizUploadClick} className="rounded-lg border border-border px-3 py-1.5 text-[13px] text-foreground-secondary hover:bg-background-secondary">변경</button>
                        </div>
                    ) : (
                        <button onClick={p.onBizUploadClick} className="rounded-lg border border-dashed border-border px-3 py-1.5 text-[13px] text-muted hover:border-primary hover:text-primary">업로드</button>
                    )}
                </div>
            </Card>
            <Card title="은행 계좌">
                <div>
                    <label className="mb-1.5 block text-[13px] text-foreground-secondary">은행</label>
                    <select value={p.bankName} onChange={(e) => p.setBankName(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary">
                        <option value="">선택</option>
                        {BANK_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                </div>
                <Input label="계좌번호" value={p.bankAccount} onChange={p.setBankAccount} />
                <Input label="예금주" value={p.bankHolder} onChange={p.setBankHolder} />
            </Card>
        </div>
    );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <h2 className="border-b border-border px-5 py-3 text-[14px] font-semibold text-heading">{title}</h2>
            <div className="space-y-3 p-5">{children}</div>
        </div>
    );
}

function KV({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between text-[14px]">
            <span className="text-foreground-secondary">{label}</span>
            <span className="text-foreground">{value}</span>
        </div>
    );
}

function Input({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
    return (
        <div>
            <label className="mb-1.5 block text-[13px] text-foreground-secondary">{label}</label>
            <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary" />
        </div>
    );
}
