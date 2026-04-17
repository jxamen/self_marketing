"use client";

import { useState } from "react";
import { type ProfileViewProps, BANK_LIST } from "./profile-shared";

type Tab = "basic" | "bank" | "biz";

export function ProfileTabbed(p: ProfileViewProps) {
    const [tab, setTab] = useState<Tab>("basic");

    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="flex gap-1 border-b border-border px-4">
                {(["basic", "bank", "biz"] as Tab[]).map((t) => (
                    <button key={t} onClick={() => setTab(t)}
                        className={`px-4 py-3 text-[14px] font-medium transition-colors ${
                            tab === t ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"
                        }`}
                    >
                        {t === "basic" ? "기본 정보" : t === "bank" ? "은행 계좌" : "사업자등록증"}
                    </button>
                ))}
            </div>

            <div className="p-5 md:p-6">
                {tab === "basic" && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">이메일</label>
                            <p className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] text-foreground">{p.profile?.email ?? "-"}</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">가입일</label>
                            <p className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] text-foreground">{p.profile?.createdAt ? p.formatDate(p.profile.createdAt) : "-"}</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">이름</label>
                            <input type="text" value={p.name} onChange={(e) => p.setName(e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">연락처</label>
                            <input type="text" value={p.phone} onChange={(e) => p.setPhone(e.target.value)} placeholder="010-0000-0000"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">사업자등록번호</label>
                            <input type="text" value={p.businessNumber} onChange={(e) => p.setBusinessNumber(e.target.value)} placeholder="000-00-00000"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                    </div>
                )}

                {tab === "bank" && (
                    <>
                        <p className="mb-4 text-[13px] text-muted">환불 및 세금계산서 발행에 사용됩니다</p>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div>
                                <label className="mb-1.5 block text-[14px] text-foreground-secondary">은행명</label>
                                <select value={p.bankName} onChange={(e) => p.setBankName(e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                                    <option value="">선택</option>
                                    {BANK_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-[14px] text-foreground-secondary">계좌번호</label>
                                <input type="text" value={p.bankAccount} onChange={(e) => p.setBankAccount(e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-[14px] text-foreground-secondary">예금주</label>
                                <input type="text" value={p.bankHolder} onChange={(e) => p.setBankHolder(e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                            </div>
                        </div>
                    </>
                )}

                {tab === "biz" && (
                    <div className="flex items-start gap-4">
                        {p.bizLicenseKey ? (
                            <div className="flex items-center gap-3">
                                <a href={p.fileUrl(p.bizLicenseKey)} target="_blank" rel="noopener noreferrer"
                                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[14px] text-primary hover:bg-primary/5">
                                    등록증 보기
                                </a>
                                <button onClick={p.onBizUploadClick} disabled={p.bizUploading}
                                    className="rounded-lg border border-border px-3 py-2 text-[14px] text-foreground-secondary hover:bg-background-secondary disabled:opacity-40">
                                    {p.bizUploading ? "업로드 중..." : "변경"}
                                </button>
                            </div>
                        ) : (
                            <button onClick={p.onBizUploadClick} disabled={p.bizUploading}
                                className="rounded-lg border border-dashed border-border px-4 py-3 text-[14px] text-muted hover:border-primary hover:text-primary">
                                {p.bizUploading ? "업로드 중..." : "파일 업로드 (이미지/PDF, 5MB 이하)"}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
