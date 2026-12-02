-- Pause existing campaigns as well as preventing new sends in the application.
-- Preserve the messages, tags, runs, settings and send history for later reactivation.
UPDATE `EmailChain` SET `active` = FALSE WHERE `active` = TRUE;
