-- drizzle-kit leaves ON DELETE out of ALTER TABLE ADD ... REFERENCES; it's added by hand.
ALTER TABLE `meal` ADD `created_by` text REFERENCES `user`(`id`) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE `meal` ADD `visibility` text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE `meal` ADD `created_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- The existing Meals are the Built-in Meals: public, with no creator.
UPDATE `meal` SET `visibility` = 'public', `created_at` = unixepoch();
