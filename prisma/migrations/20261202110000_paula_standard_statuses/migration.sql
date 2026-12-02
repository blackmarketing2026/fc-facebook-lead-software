-- Keep the existing stage IDs so all leads and their history retain their status.
INSERT INTO `PipelineStage` (`id`, `tenantId`, `name`, `position`, `isDefault`)
SELECT 'stage_neukunde', `id`, 'Neuer Lead', 1, TRUE FROM `Tenant` WHERE `slug` = 'function-concept'
ON DUPLICATE KEY UPDATE `name` = 'Neuer Lead', `position` = 1, `isDefault` = TRUE;

INSERT INTO `PipelineStage` (`id`, `tenantId`, `name`, `position`, `isDefault`)
SELECT 'stage_erstkontakt', `id`, 'Erstkontakt', 2, FALSE FROM `Tenant` WHERE `slug` = 'function-concept'
ON DUPLICATE KEY UPDATE `name` = 'Erstkontakt', `position` = 2, `isDefault` = FALSE;

INSERT INTO `PipelineStage` (`id`, `tenantId`, `name`, `position`, `isDefault`)
SELECT 'stage_angebot', `id`, 'Angebot erhalten', 3, FALSE FROM `Tenant` WHERE `slug` = 'function-concept'
ON DUPLICATE KEY UPDATE `name` = 'Angebot erhalten', `position` = 3, `isDefault` = FALSE;

INSERT INTO `PipelineStage` (`id`, `tenantId`, `name`, `position`, `isDefault`)
SELECT 'stage_gekauft', `id`, 'Abgeschlossen', 4, FALSE FROM `Tenant` WHERE `slug` = 'function-concept'
ON DUPLICATE KEY UPDATE `name` = 'Abgeschlossen', `position` = 4, `isDefault` = FALSE;

UPDATE `PipelineStage` SET `isDefault` = FALSE WHERE `id` <> 'stage_neukunde' AND `tenantId` IN (SELECT `id` FROM `Tenant` WHERE `slug` = 'function-concept');
UPDATE `Lead` SET `stageId` = 'stage_neukunde' WHERE `stageId` IS NULL AND `tenantId` IN (SELECT `id` FROM `Tenant` WHERE `slug` = 'function-concept');
