All API Requests:

(maybe noch folder aktionen hinzufügen)

| Aktion        | Method | Link          | Beschreibung                                                                                          | Gemcaht                                              |
| ------------- | ------ | :------------ | :---------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Dateien laden | GET    | /files        | Gibt ein JSON-Array mit allen Dateien und Ordnern zurück.                                             | ✓ (getall)                                           |
| Speicher-Info | GET    | /info         | Gibt Infos zum Speicherplatz zurück (z.B. { "used": 100, "total": 1000 } (ganzer Datenbankspeicher)). |                                                      |
| Erstellen     | POST   | /create-file  | Erstellt einen neuen Ordner oder Datei                                                                | ✓ (via + button)                                     |
| Umbenennen    | PUT    | /rename-file  | Ändert den Namen eines Ordner oder Datei                                                              | ✓                                                    |
| Löschen       | DELETE | /delete-file  | Löscht einen oder mehrere Ordner oder Dateien                                                         | ✓ (also multiple with deleting folders and children) |
| Verschieben   | POST   | /move-files   | Verschiebt Elemente in einen anderen Ordner (Ort)                                                     | ✓                                                    |
| Kopieren      | POST   | /copy-files   | Kopiert Elemente an einen neuen Ort                                                                   |                                                      |
| Upload        | POST   | /upload-files | Verarbeitet Datei-Uploads                                                                             | ✓ (but without creating folders and children)        |
