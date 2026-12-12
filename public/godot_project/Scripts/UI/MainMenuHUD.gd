extends CanvasLayer
class_name MainMenuHUD

## REJH_KART - UI Principal (5 Modos, 5 Pistas, RTX ON/OFF) + Controles Táctiles Android Cel

signal start_race_requested(mode: int, level_id: String, cc: String)
signal toggle_rtx_requested()
signal host_lan_requested()
signal join_lan_requested(ip: String)

var menu_panel: PanelContainer
var hud_root: Control
var touch_root: Control
var finish_panel: PanelContainer

var lbl_speed: Label
var lbl_pos_lap: Label
var lbl_item: Label
var lbl_status: Label
var lbl_finish: Label
var btn_rtx_menu: Button
var btn_rtx_hud: Button
var ip_input: LineEdit

var selected_mode: int = 0
var selected_level: String = "mountain_pass"
var selected_cc: String = "150cc"

var touch_steer: float = 0.0
var touch_throttle: float = 0.0
var touch_brake: float = 0.0
var touch_drift: bool = false
signal touch_use_item_pressed()

func _ready() -> void:
	_build_menu_ui()
	_build_hud_ui()
	_build_touch_ui()
	_build_finish_ui()
	show_menu()

func _build_menu_ui() -> void:
	menu_panel = PanelContainer.new()
	menu_panel.set_anchors_preset(Control.PRESET_CENTER)
	menu_panel.custom_minimum_size = Vector2(680, 440)
	add_child(menu_panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	menu_panel.add_child(vbox)

	var title := Label.new()
	title.text = "REJH_KART 3D GP — GODOT 4 (PC & ANDROID CEL)"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 24)
	vbox.add_child(title)

	# Fila 1: 5 Modos de Juego
	var modes_box := HBoxContainer.new()
	modes_box.alignment = BoxContainer.ALIGNMENT_CENTER
	var modes := [
		{"id": 0, "name": "Grand Prix"},
		{"id": 1, "name": "Carrera VS"},
		{"id": 2, "name": "Contrarreloj"},
		{"id": 3, "name": "Batalla Globos"},
	]
	for m in modes:
		var b := Button.new()
		b.text = m["name"]
		b.pressed.connect(func():
			selected_mode = m["id"]
		)
		modes_box.add_child(b)
	vbox.add_child(modes_box)

	# Fila 2: 5 Circuitos
	var tracks_box := HBoxContainer.new()
	tracks_box.alignment = BoxContainer.ALIGNMENT_CENTER
	var tracks := [
		{"id": "mountain_pass", "name": "Montaña"},
		{"id": "muddy_river", "name": "Pantano"},
		{"id": "desert_canyon", "name": "Desierto"},
		{"id": "city_port", "name": "Nocturna"},
		{"id": "centro_comercial_gp", "name": "Plaza Mall"},
	]
	for t in tracks:
		var tb := Button.new()
		tb.text = t["name"]
		tb.pressed.connect(func():
			selected_level = t["id"]
		)
		tracks_box.add_child(tb)
	vbox.add_child(tracks_box)

	# Fila 3: Cilindrada + RTX
	var cc_box := HBoxContainer.new()
	cc_box.alignment = BoxContainer.ALIGNMENT_CENTER
	for cc in ["50cc", "100cc", "150cc", "Mirror"]:
		var cb := Button.new()
		cb.text = cc
		cb.pressed.connect(func():
			selected_cc = cc
		)
		cc_box.add_child(cb)

	btn_rtx_menu = Button.new()
	btn_rtx_menu.text = "RTX: ON"
	btn_rtx_menu.pressed.connect(func():
		toggle_rtx_requested.emit()
	)
	cc_box.add_child(btn_rtx_menu)
	vbox.add_child(cc_box)

	# Fila 4: Multijugador LAN (PC / Cel Wi-Fi)
	var lan_box := HBoxContainer.new()
	lan_box.alignment = BoxContainer.ALIGNMENT_CENTER
	var host_btn := Button.new()
	host_btn.text = "Crear Sala LAN (Puerto 7777)"
	host_btn.pressed.connect(func():
		host_lan_requested.emit()
	)
	lan_box.add_child(host_btn)

	ip_input = LineEdit.new()
	ip_input.text = "127.0.0.1"
	ip_input.custom_minimum_size = Vector2(150, 0)
	lan_box.add_child(ip_input)

	var join_btn := Button.new()
	join_btn.text = "Unirse LAN"
	join_btn.pressed.connect(func():
		join_lan_requested.emit(ip_input.text)
	)
	lan_box.add_child(join_btn)
	vbox.add_child(lan_box)

	# Botón Iniciar Carrera
	var play_btn := Button.new()
	play_btn.text = "¡INICIAR CARRERA (60 FPS)!"
	play_btn.custom_minimum_size = Vector2(0, 52)
	play_btn.pressed.connect(func():
		start_race_requested.emit(selected_mode, selected_level, selected_cc)
	)
	vbox.add_child(play_btn)

func _build_hud_ui() -> void:
	hud_root = Control.new()
	hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hud_root)

	lbl_pos_lap = Label.new()
	lbl_pos_lap.position = Vector2(24, 18)
	lbl_pos_lap.add_theme_font_size_override("font_size", 24)
	hud_root.add_child(lbl_pos_lap)

	lbl_item = Label.new()
	lbl_item.position = Vector2(24, 54)
	lbl_item.add_theme_font_size_override("font_size", 18)
	hud_root.add_child(lbl_item)

	lbl_speed = Label.new()
	lbl_speed.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	lbl_speed.position = Vector2(-210, 18)
	lbl_speed.add_theme_font_size_override("font_size", 24)
	hud_root.add_child(lbl_speed)

	lbl_status = Label.new()
	lbl_status.set_anchors_preset(Control.PRESET_TOP_WIDE)
	lbl_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_status.position = Vector2(0, 18)
	hud_root.add_child(lbl_status)

	btn_rtx_hud = Button.new()
	btn_rtx_hud.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	btn_rtx_hud.position = Vector2(-120, 56)
	btn_rtx_hud.text = "RTX: ON"
	btn_rtx_hud.pressed.connect(func():
		toggle_rtx_requested.emit()
	)
	hud_root.add_child(btn_rtx_hud)

func _build_touch_ui() -> void:
	# Controles Táctiles en Pantalla para Android Cel (y Mouse en PC)
	touch_root = Control.new()
	touch_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	touch_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(touch_root)

	# Izquierda / Derecha (Abajo Izquierda)
	var btn_left := _make_touch_btn("◀", Vector2(28, -116), Vector2(96, 92), Control.PRESET_BOTTOM_LEFT)
	btn_left.button_down.connect(func(): touch_steer = -1.0)
	btn_left.button_up.connect(func(): touch_steer = 0.0)

	var btn_right := _make_touch_btn("▶", Vector2(138, -116), Vector2(96, 92), Control.PRESET_BOTTOM_LEFT)
	btn_right.button_down.connect(func(): touch_steer = 1.0)
	btn_right.button_up.connect(func(): touch_steer = 0.0)

	# Objeto / Derrape / Freno / Gas (Abajo Derecha)
	var btn_gas := _make_touch_btn("GAS", Vector2(-124, -120), Vector2(102, 102), Control.PRESET_BOTTOM_RIGHT)
	btn_gas.button_down.connect(func(): touch_throttle = 1.0)
	btn_gas.button_up.connect(func(): touch_throttle = 0.0)

	var btn_brake := _make_touch_btn("FRENO", Vector2(-236, -106), Vector2(96, 84), Control.PRESET_BOTTOM_RIGHT)
	btn_brake.button_down.connect(func(): touch_brake = 1.0)
	btn_brake.button_up.connect(func(): touch_brake = 0.0)

	var btn_drift := _make_touch_btn("DRIFT", Vector2(-124, -228), Vector2(102, 84), Control.PRESET_BOTTOM_RIGHT)
	btn_drift.button_down.connect(func(): touch_drift = true)
	btn_drift.button_up.connect(func(): touch_drift = false)

	var btn_item := _make_touch_btn("OBJETO", Vector2(28, -222), Vector2(118, 76), Control.PRESET_BOTTOM_LEFT)
	btn_item.pressed.connect(func(): touch_use_item_pressed.emit())

func _make_touch_btn(txt: String, pos: Vector2, sz: Vector2, preset: Control.LayoutPreset) -> Button:
	var b := Button.new()
	b.text = txt
	b.set_anchors_preset(preset)
	b.position = pos
	b.custom_minimum_size = sz
	b.modulate = Color(1, 1, 1, 0.78)
	touch_root.add_child(b)
	return b

func _build_finish_ui() -> void:
	finish_panel = PanelContainer.new()
	finish_panel.set_anchors_preset(Control.PRESET_CENTER)
	finish_panel.custom_minimum_size = Vector2(420, 220)
	finish_panel.visible = false
	add_child(finish_panel)

	var vb := VBoxContainer.new()
	finish_panel.add_child(vb)

	lbl_finish = Label.new()
	lbl_finish.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_finish.add_theme_font_size_override("font_size", 20)
	vb.add_child(lbl_finish)

	var back_btn := Button.new()
	back_btn.text = "Volver al Menú"
	back_btn.pressed.connect(show_menu)
	vb.add_child(back_btn)

func show_menu() -> void:
	menu_panel.visible = true
	hud_root.visible = false
	touch_root.visible = false
	finish_panel.visible = false

func show_gameplay() -> void:
	menu_panel.visible = false
	hud_root.visible = true
	touch_root.visible = true
	finish_panel.visible = false

func show_finish(text: String) -> void:
	finish_panel.visible = true
	lbl_finish.text = text

func set_rtx_label(enabled: bool) -> void:
	var txt := "RTX: ON" if enabled else "RTX: OFF"
	btn_rtx_menu.text = txt
	btn_rtx_hud.text = txt

func update_hud(kmh: int, pos: int, lap: int, cp: int, item: String, extra: String) -> void:
	lbl_speed.text = "%d KM/H" % kmh
	lbl_pos_lap.text = "%dº | Vuelta %d/3 | CP %d/3" % [pos, lap, cp]
	lbl_item.text = "Objeto: %s" % (item if item != "" else "---")
	lbl_status.text = extra
