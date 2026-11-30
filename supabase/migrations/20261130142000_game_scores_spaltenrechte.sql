-- =====================================================================
-- game_scores: Browser darf nur noch die Ergebnis-Spalten eintragen
--
-- Bisher hatte authenticated INSERT auf die ganze Tabelle. Damit konnte der
-- Browser created_at selbst setzen (z. B. in die Vergangenheit) – das
-- verfaelscht die Reihenfolge bei Gleichstand (frueheres Datum gewinnt) und
-- umgeht die Pruefung „hoechstens ein Ergebnis je Spiel alle 3 Sekunden“
-- sowie das Tageslimit in score_problem().
--
-- Ab jetzt nur noch: game_key, variant, points, max_points, seconds.
--   id, created_at : setzt immer die Datenbank (Default)
--   user_id        : Default auth.uid(); die Policy „users insert own“
--                    prueft ohnehin user_id = auth.uid()
--
-- Rueckwaertskompatibel: saveScore (src/games/scores.ts) sendet genau diese
-- fuenf Spalten und liest nach dem Insert nichts zurueck.
-- =====================================================================

revoke insert on public.game_scores from authenticated;
grant insert (game_key, variant, points, max_points, seconds) on public.game_scores to authenticated;
