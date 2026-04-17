import { TEMPLATE_CATALOG, TEMPLATE_COLORABLE_SLOTS, type TemplateSlot } from "@/lib/templates/client-templates";
import { TemplateThumbnail } from "./TemplateThumbnail";
import { CardSaveButton, PlacementCard, SegmentButton, SizeSlider, WidgetControl } from "./ui";

export function TemplatePicker({
    currentTemplates,
    setTemplate,
    onSave,
    saving,
    previewHost,
    headerHeight,
    sidebarWidth,
    footerPadding,
    menuPlacement,
    menuTopPosition,
    menuTopAlign,
    headerWidgets,
    setHeaderWidgets,
    setHeaderHeight,
    setSidebarWidth,
    setFooterPadding,
    setMenuPlacement,
    setMenuTopPosition,
    setMenuTopAlign,
    templateColors,
    setTemplateColor,
}: {
    currentTemplates: Record<TemplateSlot, string>;
    setTemplate: (slot: TemplateSlot, id: string) => void;
    onSave: () => void;
    saving: boolean;
    previewHost: string;
    headerHeight: number;
    sidebarWidth: number;
    footerPadding: number;
    menuPlacement: "lnb" | "top";
    menuTopPosition: "header" | "below";
    menuTopAlign: "left" | "center" | "right";
    dashboardShowNotices: boolean;
    dashboardShowFaqs: boolean;
    setHeaderHeight: (n: number) => void;
    setSidebarWidth: (n: number) => void;
    setFooterPadding: (n: number) => void;
    setMenuPlacement: (p: "lnb" | "top") => void;
    setMenuTopPosition: (p: "header" | "below") => void;
    setMenuTopAlign: (p: "left" | "center" | "right") => void;
    setDashboardShowNotices: (v: boolean) => void;
    setDashboardShowFaqs: (v: boolean) => void;
    headerWidgets: { points: { show: boolean; position: "header" | "lnb" | "footer" }; user: { show: boolean; position: "header" | "lnb" | "footer" } };
    setHeaderWidgets: (next: { points: { show: boolean; position: "header" | "lnb" | "footer" }; user: { show: boolean; position: "header" | "lnb" | "footer" } }) => void;
    templateColors: Partial<Record<TemplateSlot, string>>;
    setTemplateColor: (slot: TemplateSlot, color: string | undefined) => void;
}) {
    const SLOT_LABELS: Record<TemplateSlot, string> = {
        header: "헤더 (Header)",
        lnb: "사이드바 (LNB)",
        footer: "푸터 (Footer)",
        login: "로그인 (Login)",
        register: "회원가입 (Register)",
        products: "상품 리스트 (Products)",
        orders: "주문내역 (Orders)",
        wallet: "포인트/지갑 (Wallet)",
        "order-form": "주문서 (Order Form)",
        charge: "충전 관리 (Charge)",
        "charge-modal": "충전 요청 모달 (Charge Modal)",
        profile: "내 정보 (Profile)",
    };

    return (
        <div className="space-y-6">
            <div className="rounded-xl border border-border bg-background px-5 py-4">
                <p className="text-[14px] text-foreground-secondary">
                    총판 클라이언트 페이지의 각 영역에 적용될 템플릿을 선택합니다.
                    저장 후 <span className="font-semibold text-foreground">프리뷰 새 탭</span> 버튼으로 실제 페이지에서 확인하세요.
                </p>
            </div>

            {/* 헤더 위젯 (포인트, 로그아웃) */}
            <div className="rounded-xl border border-border bg-background">
                <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-[15px] font-semibold text-heading">헤더 위젯</h2>
                        <p className="mt-0.5 text-[13px] text-muted">포인트 잔액 · 로그아웃 버튼의 노출 여부와 위치(헤더/LNB/푸터)를 설정합니다</p>
                    </div>
                    <CardSaveButton onSave={onSave} saving={saving} />
                </div>
                <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
                    <WidgetControl
                        label="포인트 (잔액 P)"
                        value={headerWidgets.points}
                        onChange={(v) => setHeaderWidgets({ ...headerWidgets, points: v })}
                    />
                    <WidgetControl
                        label="로그아웃 버튼"
                        value={headerWidgets.user}
                        onChange={(v) => setHeaderWidgets({ ...headerWidgets, user: v })}
                    />
                </div>
            </div>

            {/* 메뉴 위치 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-[15px] font-semibold text-heading">메뉴 위치</h2>
                        <p className="mt-0.5 text-[13px] text-muted">메뉴를 좌측 LNB에 두거나 헤더 아래 상단 가로 네비로 배치합니다</p>
                    </div>
                    <CardSaveButton onSave={onSave} saving={saving} />
                </div>
                <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
                    <PlacementCard
                        active={menuPlacement === "lnb"}
                        onClick={() => setMenuPlacement("lnb")}
                        label="좌측 LNB"
                        description="기본값. 좌측 세로 사이드바에 메뉴 표시"
                        thumbnail={(
                            <div className="flex h-16 gap-1">
                                <div className="w-12 rounded-md border border-border bg-background-secondary p-1">
                                    <div className="h-1.5 rounded bg-primary/60" />
                                    <div className="mt-1 h-1.5 rounded bg-border" />
                                    <div className="mt-0.5 h-1.5 rounded bg-border" />
                                    <div className="mt-0.5 h-1.5 rounded bg-border" />
                                </div>
                                <div className="flex-1 rounded-md bg-background-secondary/50" />
                            </div>
                        )}
                    />
                    <PlacementCard
                        active={menuPlacement === "top"}
                        onClick={() => setMenuPlacement("top")}
                        label="상단 가로 네비"
                        description="헤더 아래 가로 메뉴. LNB 대신 상단에서 이동"
                        thumbnail={(
                            <div className="space-y-1">
                                <div className="flex gap-1 rounded-md border border-border bg-background-secondary p-1">
                                    <div className="h-3 w-10 rounded bg-primary/60" />
                                    <div className="h-3 w-8 rounded bg-border" />
                                    <div className="h-3 w-8 rounded bg-border" />
                                    <div className="h-3 w-8 rounded bg-border" />
                                </div>
                                <div className="h-10 rounded-md bg-background-secondary/50" />
                            </div>
                        )}
                    />
                </div>

                {/* 상단 네비 세부 설정 */}
                {menuPlacement === "top" && (
                    <div className="border-t border-border px-6 py-5">
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            {/* 표시 위치 */}
                            <div>
                                <p className="mb-2 text-[13px] font-medium text-foreground">표시 위치</p>
                                <div className="flex gap-2">
                                    <SegmentButton
                                        active={menuTopPosition === "header"}
                                        onClick={() => setMenuTopPosition("header")}
                                        label="헤더 내부"
                                    />
                                    <SegmentButton
                                        active={menuTopPosition === "below"}
                                        onClick={() => setMenuTopPosition("below")}
                                        label="헤더 아래"
                                    />
                                </div>
                                <p className="mt-2 text-[12px] text-muted">
                                    {menuTopPosition === "header"
                                        ? "헤더 영역에 오버레이됩니다 (공간 절약)"
                                        : "헤더 아래 별도 바로 표시됩니다 (공간 분리)"}
                                </p>
                            </div>
                            {/* 가로 정렬 */}
                            <div>
                                <p className="mb-2 text-[13px] font-medium text-foreground">가로 정렬</p>
                                <div className="flex gap-2">
                                    <SegmentButton
                                        active={menuTopAlign === "left"}
                                        onClick={() => setMenuTopAlign("left")}
                                        label="왼쪽"
                                    />
                                    <SegmentButton
                                        active={menuTopAlign === "center"}
                                        onClick={() => setMenuTopAlign("center")}
                                        label="중앙"
                                    />
                                    <SegmentButton
                                        active={menuTopAlign === "right"}
                                        onClick={() => setMenuTopAlign("right")}
                                        label="오른쪽"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* 레이아웃 크기 조절 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-[15px] font-semibold text-heading">레이아웃 크기</h2>
                        <p className="mt-0.5 text-[13px] text-muted">헤더 높이 · 사이드바 폭 · 푸터 패딩을 조절합니다</p>
                    </div>
                    <CardSaveButton onSave={onSave} saving={saving} />
                </div>
                <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-3">
                    <SizeSlider
                        label="헤더 높이"
                        value={headerHeight}
                        min={40}
                        max={96}
                        step={2}
                        unit="px"
                        onChange={setHeaderHeight}
                    />
                    <SizeSlider
                        label="사이드바 폭"
                        value={sidebarWidth}
                        min={180}
                        max={320}
                        step={4}
                        unit="px"
                        hint="아이콘 전용 LNB 는 항상 64px"
                        onChange={setSidebarWidth}
                    />
                    <SizeSlider
                        label="푸터 패딩"
                        value={footerPadding}
                        min={8}
                        max={48}
                        step={2}
                        unit="px"
                        hint="상하 여백 기준 (variant 에 따라 배수)"
                        onChange={setFooterPadding}
                    />
                </div>
            </div>

            {(Object.keys(SLOT_LABELS) as TemplateSlot[]).map((slot) => {
                const variants = TEMPLATE_CATALOG[slot];
                const selected = currentTemplates[slot];
                const previewPath =
                    slot === "login" ? "/login" :
                    slot === "register" ? "/signup" :
                    slot === "products" ? "/products" :
                    slot === "orders" ? "/orders" :
                    slot === "wallet" ? "/wallet" :
                    slot === "order-form" ? "/products/1" :
                    slot === "charge" ? "/charge" :
                    slot === "charge-modal" ? "/charge" :
                    slot === "profile" ? "/profile" :
                    "/dashboard";
                const slotColor = templateColors[slot];
                const colorable = TEMPLATE_COLORABLE_SLOTS.includes(slot);
                return (
                    <div key={slot} className="rounded-xl border border-border bg-background">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-[15px] font-semibold text-heading">{SLOT_LABELS[slot]}</h2>
                            <div className="flex items-center gap-2">
                                {colorable && (
                                    <div className="flex items-center gap-1 rounded-lg border border-border px-2 py-1">
                                        <span className="text-[11px] text-muted">컬러</span>
                                        <label
                                            className="relative inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-border"
                                            style={{ backgroundColor: slotColor ?? "transparent" }}
                                            title="이 페이지의 강조 컬러 (primary 오버라이드)"
                                        >
                                            <input type="color" value={slotColor ?? "#533afd"}
                                                onChange={(e) => setTemplateColor(slot, e.target.value)}
                                                className="absolute inset-0 cursor-pointer opacity-0" />
                                            {!slotColor && (
                                                <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted"><circle cx="10" cy="10" r="6" /></svg>
                                            )}
                                        </label>
                                        {slotColor && (
                                            <button onClick={() => setTemplateColor(slot, undefined)}
                                                className="rounded px-1 text-[12px] text-muted hover:bg-background-secondary" title="기본(테마) 컬러로">×</button>
                                        )}
                                    </div>
                                )}
                                <a href={`http://${previewHost}${previewPath}`} target="_blank" rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[12px] text-foreground-secondary hover:bg-background-secondary hover:text-primary">
                                    <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M8 3H5C3.9 3 3 3.9 3 5V15C3 16.1 3.9 17 5 17H15C16.1 17 17 16.1 17 15V12" /><path d="M12 3H17V8" /><path d="M9 11L17 3" /></svg>
                                    프리뷰
                                </a>
                                <CardSaveButton onSave={onSave} saving={saving} />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                            {variants.map((v) => {
                                const active = selected === v.id;
                                return (
                                    <button key={v.id} onClick={() => setTemplate(slot, v.id)}
                                        className={`relative rounded-xl border-2 p-4 text-left transition-all ${
                                            active
                                                ? "border-primary bg-primary/5 shadow-sm"
                                                : "border-border bg-background hover:border-primary/40 hover:shadow-sm"
                                        }`}
                                    >
                                        {active && (
                                            <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">✓</span>
                                        )}
                                        <TemplateThumbnail slot={slot} id={v.id} />
                                        <p className="mt-3 text-[14px] font-semibold text-heading">{v.name}</p>
                                        <p className="mt-0.5 text-[12px] text-foreground-secondary">{v.description}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                );
            })}

            <div className="flex items-center gap-3">
                <button onClick={onSave} disabled={saving}
                    className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {saving ? "저장 중..." : "템플릿 저장"}
                </button>
            </div>
        </div>
    );
}
