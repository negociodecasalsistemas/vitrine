CREATE TABLE `purchases` (
	`id` varchar(32) NOT NULL,
	`userId` int NOT NULL,
	`nicheSlug` varchar(80) NOT NULL,
	`palette` varchar(32) NOT NULL,
	`whatsapp` varchar(32) NOT NULL,
	`content` json,
	`status` enum('pendente','pago') NOT NULL DEFAULT 'pago',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `purchases_id` PRIMARY KEY(`id`)
);
