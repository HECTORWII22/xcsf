=========================================================
  REJH_KART — PROYECTO GODOT ENGINE 4.3+ (PC & ANDROID)
=========================================================

CÓMO ABRIR Y EXPORTAR PARA PC Y CELULAR (ANDROID):

1. Descarga e instala Godot Engine 4.3 (versión estándar GDScript) desde:
   https://godotengine.org/download

2. Abre Godot -> Clic en "Import" -> Selecciona el archivo `project.godot`
   dentro de esta carpeta.

3. PROBAR EN PC:
   - Presiona F5 (o el botón Play arriba a la derecha).
   - Controles PC:
     * W / Flecha Arriba : Acelerar
     * S / Flecha Abajo  : Freno / Reversa
     * A / D             : Girar
     * Shift             : Derrape + Mini-Turbo (Azul / Naranja)
     * Espacio           : Usar Objeto (?, Champiñón, Caparazón, Bomba, Estrella)
     * R                 : Activar / Desactivar modo RTX (SDFGI, SSR, Bloom, Faros)

4. EXPORTAR PARA PC (.exe) O CELULAR (.apk):
   - Menú `Project -> Export...`
   - Ya están listos los dos presets en `export_presets.cfg`:
     * `Windows Desktop (PC)` -> Exporta `REJH_KART.exe`
     * `Android Mobile (Cel)` -> Exporta `REJH_KART.apk` (incluye controles táctiles en pantalla y optimización Mobile a 60 FPS)

CARPETAS INCLUIDAS:
  REJH_KART/
  ├── Scenes/Main.tscn
  ├── Scripts/
  │   ├── Vehicles/KartController.gd   (Físicas + Hitbox suelo RayCast3D + Faros)
  │   ├── DriftSystem/DriftSystem.gd   (Derrapes y Mini-Turbo)
  │   ├── ItemSystem/ItemSystem.gd     (Objetos, Cajas ? y Trampas ¿)
  │   ├── Maps/TrackSystem.gd          (5 circuitos con StaticBody3D suelo y rampas)
  │   ├── RaceSystem/RaceManager.gd    (Checkpoints, vueltas, posiciones y 5 modos)
  │   ├── AI/AIRacer.gd                (12 rivales IA con globos)
  │   ├── Graphics/RTXManager.gd       (RTX SDFGI / SSR / Bloom / Luces)
  │   ├── Multiplayer/LANMultiplayer.gd (Multijugador LAN UDP/ENet puerto 7777)
  │   └── UI/MainMenuHUD.gd            (Menú 5 modos, HUD y controles táctiles Cel)
