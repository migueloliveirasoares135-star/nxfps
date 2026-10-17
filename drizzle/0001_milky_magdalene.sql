CREATE TABLE `licenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(32) NOT NULL,
	`plan` enum('Essencial','Pro','Ultimate') NOT NULL DEFAULT 'Pro',
	`status` enum('Pendente','Ativa','Revogada','Expirada') NOT NULL DEFAULT 'Pendente',
	`hwid` varchar(128),
	`activatedAt` timestamp,
	`expiresAt` timestamp NOT NULL,
	`lastSeenAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `licenses_id` PRIMARY KEY(`id`),
	CONSTRAINT `licenses_key_unique` UNIQUE(`key`)
);
