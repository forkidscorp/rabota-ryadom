CREATE TABLE `conversions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lead_id` integer NOT NULL,
	`external_conversion_id` text NOT NULL,
	`offer_external_id` text,
	`offer_name` text,
	`status` text DEFAULT 'unknown' NOT NULL,
	`payout` real,
	`raw_payload` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `conversions_lead_external_unique` ON `conversions` (`lead_id`,`external_conversion_id`);--> statement-breakpoint
CREATE INDEX `idx_conversions_status_created` ON `conversions` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `lead_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lead_id` integer NOT NULL,
	`type` text NOT NULL,
	`metadata_json` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_lead_events_lead_type` ON `lead_events` (`lead_id`,`type`);--> statement-breakpoint
CREATE INDEX `idx_lead_events_type_created` ON `lead_events` (`type`,`created_at`);--> statement-breakpoint
CREATE TABLE `leads` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`public_id` text NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`phone_hash` text NOT NULL,
	`city` text NOT NULL,
	`age` integer NOT NULL,
	`transport` text NOT NULL,
	`device` text NOT NULL,
	`previous_yandex_activity` text NOT NULL,
	`source` text DEFAULT 'direct' NOT NULL,
	`vacancy_external_id` text,
	`utm_source` text,
	`utm_medium` text,
	`utm_campaign` text,
	`utm_content` text,
	`utm_term` text,
	`qualified` integer NOT NULL,
	`qualification_reason` text,
	`offer_id` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`redirected_at` integer,
	`manual_redirect_url` text,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leads_public_id_unique` ON `leads` (`public_id`);--> statement-breakpoint
CREATE INDEX `idx_leads_phone_hash_created_at` ON `leads` (`phone_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_leads_created_at` ON `leads` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_leads_source` ON `leads` (`source`);--> statement-breakpoint
CREATE INDEX `idx_leads_vacancy` ON `leads` (`vacancy_external_id`);--> statement-breakpoint
CREATE TABLE `offers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`pampadu_base_url` text,
	`redirect_mode` text DEFAULT 'automatic' NOT NULL,
	`income_text` text,
	`min_age` integer DEFAULT 18 NOT NULL,
	`recent_activity_exclusion_days` integer DEFAULT 60 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `offers_slug_unique` ON `offers` (`slug`);--> statement-breakpoint
CREATE TABLE `unmatched_postbacks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lead_public_id` text,
	`raw_payload` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `visitor_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_id` text NOT NULL,
	`type` text NOT NULL,
	`source` text DEFAULT 'direct' NOT NULL,
	`vacancy_external_id` text,
	`city` text,
	`metadata_json` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `visitor_events_session_type_unique` ON `visitor_events` (`session_id`,`type`);--> statement-breakpoint
CREATE INDEX `idx_visitor_events_type_created` ON `visitor_events` (`type`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_visitor_events_vacancy` ON `visitor_events` (`vacancy_external_id`);