1. ~~Frontend in seperaten Ordner verschieben~~
2. im Backend alle Zugriffe auf Filemanager Storage (supabase) zu "Filemanager/date.txt" ändern, da Datein für den Editor dazukommen, welche in "editor/datei.md" gespeichert werden
3. irgendwann mal deployen
4. im editor backend checken ob ein item schon existiert in dem folder also duplikate ja aber nicht im gleichen folder checken ob das schon gemacht ist (checken ob ein item mit gleichem namen in der gleichen path depth schon existiert)
5. ~~routing für den editor machen aber nur für die dateien da man nur dateien öffnen kann und keine ordner also dass man mit einem link zu einer datei direkt die datei offen hat wenn man den link öffnet~~
6. ~~muss ich beim choice menu wenn man rechts click auf sidepanel macht wirklich immer confirm modal oder triggeraction machen kann ich nicht direkt die passende funktion callen~~
7. download button hinzufügen womit man die markdown datei herunterladen kann am besten ein butten links neben editor wo man den view wechseln kann
8. für die dateien in supabase noch urls generieren lassen damit man die referenzieren kann in den markdown files
9. ein button neben download womit man einen shared link erstellen kann aber davor wird geschaut ob schon einer existiert falls ja bekommt man diesen // oh nicht gemacht bruh
10. im editor and filemanager/ uploader die daten in state speichern (editor.state.svelte.ts and filemanager.state.svelte.ts) so the data is not always pulled again after reload and add a reload button to reload/ get the data from the server again manually --> editor nicht is in svelte ruin das speichert von selber und wenn man wechselt reloaded es nicht also bei editor ok maybe filemanager schauen
11. in der datenbank eine funktion erstellen die abgelaufene links löscht
12. in supabase die ip des backends hinzufügen damit nur das backend zugriff hat ip whitelisting
13. PEPPER check hinzufügen bei verifyPassword
14. In Supabase Ratelimiter aktivieren
15. testen ob inputs valid sind da z.b. admin als username oder bei daten(01.01.2020) schauen ob es sinn macht also z.b von 1930 bis jz alles ok für created at oder so und keine negativen daten etc so sachen halt
16. Eine Regel einführen wie oft ein shared link geöffnet werden darf
17. services and controller in eine class packen mit name von der jetzigen datei und dann dort drinne die funktionen machen dann ist es UserController.getAll
18. wenn pro plan unter authentication --> configuration --> Sessions --> user sessions configure these values (it is how long the refresh token is valid)
19. errors besser anzeigen z.b. wenn man ein error beim einloggen oder registrieren hat
20. zod verification auch in filemanager controllers
