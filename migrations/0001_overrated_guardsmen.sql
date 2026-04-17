CREATE TABLE `email_send_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer,
	`recipient_email` text NOT NULL,
	`template_type` text NOT NULL,
	`subject` text NOT NULL,
	`ncp_request_id` text,
	`status` text NOT NULL,
	`error_message` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `email_verification_tokens` ADD `type` text DEFAULT 'verify_email' NOT NULL;