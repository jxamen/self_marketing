ALTER TABLE `products` ADD `min_days` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `distributors` DROP COLUMN `commission_rate`;