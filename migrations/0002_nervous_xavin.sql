CREATE TABLE `distributors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`domain` text,
	`status` text DEFAULT 'active' NOT NULL,
	`commission_rate` real DEFAULT 0 NOT NULL,
	`contact_name` text,
	`contact_email` text,
	`contact_phone` text,
	`business_number` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `distributors_domain_unique` ON `distributors` (`domain`);--> statement-breakpoint
CREATE INDEX `idx_distributors_status` ON `distributors` (`status`);--> statement-breakpoint
CREATE INDEX `idx_distributors_domain` ON `distributors` (`domain`);