-- 상품별 접수/진행 스케줄 설정
-- daily_cutoff_hour: 일일 접수 마감 시간 (0-23, KST). NULL = 24시간 접수
-- process_weekends:  주말(토일) 처리 여부 (0=제외, 1=허용)
-- process_holidays:  공휴일 처리 여부 (0=제외, 1=허용)
-- processing_lag_days: 접수일로부터 진행 시작까지 영업일 지연 (0=당일, 1=익일)

ALTER TABLE `products` ADD `daily_cutoff_hour` integer;
--> statement-breakpoint
ALTER TABLE `products` ADD `process_weekends` integer NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE `products` ADD `process_holidays` integer NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE `products` ADD `processing_lag_days` integer NOT NULL DEFAULT 0;
