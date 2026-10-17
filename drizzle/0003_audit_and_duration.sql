ALTER TABLE `licenses` ADD `durationDays` int;--> statement-breakpoint
CREATE TABLE `auditLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actor` varchar(64) NOT NULL,
	`action` varchar(64) NOT NULL,
	`licenseId` int,
	`licenseKey` varchar(32),
	`detail` text,
	`ip` varchar(64),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `auditLogs_id` PRIMARY KEY(`id`)
);
