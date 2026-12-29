CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`body` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `room_expiry` ON `rooms` (`expires`);--> statement-breakpoint
CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`score` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `day_scores` ON `runs` (`day`,`score`);