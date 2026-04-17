-- media_sources: unit_price 제거 불가 (SQLite ALTER TABLE DROP COLUMN 미지원)
-- 대신 offerwall 컬럼 추가
ALTER TABLE `media_sources` ADD `offerwall` integer NOT NULL DEFAULT 0;
--> statement-breakpoint
-- media_product_settings 테이블 생성
CREATE TABLE `media_product_settings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`media_id` integer NOT NULL,
	`product_type_code` text NOT NULL,
	`api_enabled` integer NOT NULL DEFAULT 1,
	`sort_method` text NOT NULL DEFAULT 'sequential',
	`daily_max_participation` integer NOT NULL DEFAULT 5,
	`rejoin_limit_days` integer NOT NULL DEFAULT 1,
	`unit_price` real NOT NULL DEFAULT 0,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_mps_media_product` ON `media_product_settings` (`media_id`,`product_type_code`);
--> statement-breakpoint
CREATE INDEX `idx_mps_media` ON `media_product_settings` (`media_id`);
