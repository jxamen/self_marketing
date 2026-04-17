CREATE TABLE `email_verification_tokens` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`token` text NOT NULL,
	`expires_at` text NOT NULL,
	`used_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `email_verification_tokens_token_unique` ON `email_verification_tokens` (`token`);--> statement-breakpoint
CREATE TABLE `refresh_tokens` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	`revoked_at` text,
	`ip` text,
	`user_agent` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `refresh_tokens_token_hash_unique` ON `refresh_tokens` (`token_hash`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'pending_verification' NOT NULL,
	`email_verified_at` text,
	`two_factor_secret` text,
	`distributor_id` integer,
	`media_id` integer,
	`last_login_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `distributor_products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`distributor_id` integer NOT NULL,
	`product_id` integer NOT NULL,
	`sale_price` real NOT NULL,
	`is_visible` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_dp_dist_prod` ON `distributor_products` (`distributor_id`,`product_id`);--> statement-breakpoint
CREATE INDEX `idx_dp_distributor` ON `distributor_products` (`distributor_id`);--> statement-breakpoint
CREATE INDEX `idx_dp_product` ON `distributor_products` (`product_id`);--> statement-breakpoint
CREATE TABLE `product_fields` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_id` integer NOT NULL,
	`field_key` text NOT NULL,
	`field_type` text NOT NULL,
	`label` text NOT NULL,
	`placeholder` text,
	`help_text` text,
	`is_required` integer DEFAULT 1 NOT NULL,
	`default_value` text,
	`options_json` text,
	`validation_json` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_pf_product_key` ON `product_fields` (`product_id`,`field_key`);--> statement-breakpoint
CREATE INDEX `idx_pf_product_order` ON `product_fields` (`product_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `product_sub_types` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_type` text NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_pst_type_code` ON `product_sub_types` (`product_type`,`code`);--> statement-breakpoint
CREATE INDEX `idx_pst_type_order` ON `product_sub_types` (`product_type`,`sort_order`);--> statement-breakpoint
CREATE TABLE `product_types` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`has_fulfillment` integer DEFAULT 0 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_types_code_unique` ON `product_types` (`code`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_type` text NOT NULL,
	`sub_type_code` text,
	`title` text NOT NULL,
	`description` text,
	`base_cost` real NOT NULL,
	`min_price` real NOT NULL,
	`min_quantity` integer DEFAULT 10 NOT NULL,
	`max_quantity` integer DEFAULT 10000 NOT NULL,
	`default_fulfillment` real DEFAULT 100 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_by` integer,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_products_product_type` ON `products` (`product_type`);--> statement-breakpoint
CREATE INDEX `idx_products_sub_type` ON `products` (`sub_type_code`);--> statement-breakpoint
CREATE INDEX `idx_products_active` ON `products` (`is_active`);--> statement-breakpoint
CREATE TABLE `charge_request_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`charge_request_id` text NOT NULL,
	`action` text NOT NULL,
	`performed_by` text NOT NULL,
	`detail` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_crl_charge_request` ON `charge_request_logs` (`charge_request_id`);--> statement-breakpoint
CREATE INDEX `idx_crl_action` ON `charge_request_logs` (`action`);--> statement-breakpoint
CREATE TABLE `charge_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`client_type` text NOT NULL,
	`supply_amount` integer NOT NULL,
	`vat_amount` integer NOT NULL,
	`total_amount` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`payment_confirmed` integer DEFAULT 0 NOT NULL,
	`payment_confirmed_by` text,
	`payment_confirmed_at` text,
	`invoice_issued` integer DEFAULT 0 NOT NULL,
	`invoice_issued_by` text,
	`invoice_issued_at` text,
	`invoice_id` text,
	`approved` integer DEFAULT 0 NOT NULL,
	`approved_by` text,
	`approved_at` text,
	`memo` text,
	`canceled_at` text,
	`canceled_by` text,
	`cancel_reason` text,
	`created_by` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_cr_client` ON `charge_requests` (`client_id`,`client_type`);--> statement-breakpoint
CREATE INDEX `idx_cr_status` ON `charge_requests` (`status`);--> statement-breakpoint
CREATE INDEX `idx_cr_created_at` ON `charge_requests` (`created_at`);--> statement-breakpoint
CREATE TABLE `client_balances` (
	`client_id` text NOT NULL,
	`client_type` text NOT NULL,
	`available` integer DEFAULT 0 NOT NULL,
	`total_charged` integer DEFAULT 0 NOT NULL,
	`total_used` integer DEFAULT 0 NOT NULL,
	`total_refunded` integer DEFAULT 0 NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	PRIMARY KEY(`client_id`, `client_type`)
);
--> statement-breakpoint
CREATE TABLE `client_credit_ledger` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`client_type` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`balance_after` integer NOT NULL,
	`reference_type` text,
	`reference_id` text,
	`description` text,
	`created_by` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_ccl_client` ON `client_credit_ledger` (`client_id`,`client_type`);--> statement-breakpoint
CREATE INDEX `idx_ccl_type` ON `client_credit_ledger` (`type`);--> statement-breakpoint
CREATE INDEX `idx_ccl_reference` ON `client_credit_ledger` (`reference_type`,`reference_id`);--> statement-breakpoint
CREATE INDEX `idx_ccl_created_at` ON `client_credit_ledger` (`created_at`);--> statement-breakpoint
CREATE TABLE `tax_invoices` (
	`id` text PRIMARY KEY NOT NULL,
	`charge_request_id` text,
	`client_id` text NOT NULL,
	`client_type` text NOT NULL,
	`invoice_number` text NOT NULL,
	`supply_amount` integer NOT NULL,
	`vat_amount` integer NOT NULL,
	`total_amount` integer NOT NULL,
	`issue_date` text NOT NULL,
	`issuer_info` text NOT NULL,
	`receiver_info` text NOT NULL,
	`status` text DEFAULT 'issued' NOT NULL,
	`pdf_key` text,
	`nts_confirmation` text,
	`created_by` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tax_invoices_invoice_number_unique` ON `tax_invoices` (`invoice_number`);--> statement-breakpoint
CREATE INDEX `idx_ti_charge_request` ON `tax_invoices` (`charge_request_id`);--> statement-breakpoint
CREATE INDEX `idx_ti_client` ON `tax_invoices` (`client_id`,`client_type`);--> statement-breakpoint
CREATE INDEX `idx_ti_status` ON `tax_invoices` (`status`);--> statement-breakpoint
CREATE TABLE `order_field_values` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` integer NOT NULL,
	`field_key` text NOT NULL,
	`field_value` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_ofv_order_key` ON `order_field_values` (`order_id`,`field_key`);--> statement-breakpoint
CREATE INDEX `idx_ofv_order` ON `order_field_values` (`order_id`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`distributor_id` integer NOT NULL,
	`client_id` text NOT NULL,
	`product_id` integer NOT NULL,
	`quantity` integer NOT NULL,
	`unit_price` real NOT NULL,
	`total_price` real NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`real_quota` integer,
	`synth_quota` integer,
	`fulfillment_ratio` real,
	`distribution_policy` text,
	`seed` text,
	`track` text DEFAULT 'standard' NOT NULL,
	`canceled_at` text,
	`cancel_reason` text,
	`completed_at` text,
	`created_by` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_orders_distributor` ON `orders` (`distributor_id`);--> statement-breakpoint
CREATE INDEX `idx_orders_client` ON `orders` (`client_id`);--> statement-breakpoint
CREATE INDEX `idx_orders_product` ON `orders` (`product_id`);--> statement-breakpoint
CREATE INDEX `idx_orders_status` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `idx_orders_created` ON `orders` (`created_at`);