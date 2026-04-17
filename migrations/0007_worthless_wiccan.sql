CREATE TABLE `media_sources` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`code` text NOT NULL,
	`adapter_type` text NOT NULL,
	`api_endpoint` text,
	`api_key` text,
	`api_secret` text,
	`webhook_url` text,
	`hmac_secret` text,
	`unit_price` real DEFAULT 0 NOT NULL,
	`commission_rate` real DEFAULT 0 NOT NULL,
	`fetch_interval` integer DEFAULT 300 NOT NULL,
	`field_mapping_json` text,
	`config_json` text,
	`status` text DEFAULT 'inactive' NOT NULL,
	`kill_switch` integer DEFAULT 0 NOT NULL,
	`health_status` text DEFAULT 'unknown' NOT NULL,
	`last_health_check` text,
	`failure_count` integer DEFAULT 0 NOT NULL,
	`created_by` integer,
	`updated_by` integer,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_sources_code_unique` ON `media_sources` (`code`);--> statement-breakpoint
CREATE INDEX `idx_media_sources_status` ON `media_sources` (`status`);--> statement-breakpoint
CREATE INDEX `idx_media_sources_adapter` ON `media_sources` (`adapter_type`);