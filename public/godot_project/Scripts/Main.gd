extends Node3D

## REJH_KART - Escena Principal Godot 4.3 (PC & Android Cel, 60 FPS)
## Circuito cerrado de 3 vueltas: donde inicia, termina.

var track_system: TrackSystem
var player_kart: KartController
var camera: Camera3D
var rtx_manager: RTXManager
var race_manager: RaceManager
var lan_multiplayer: LANMultiplayer
var hud: MainMenuHUD
var ai_racers: Array[AIRacer] = []

func _ready() -> void:
	_setup_environment_and_lights()
	_setup_subsystems()
	_setup_camera()

func _setup_environment_and_lights() -> void:
	var world_env := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	sky.sky_material = ProceduralSkyMaterial.new()
	env.sky = sky
	world_env.environment = env
	add_child(world_env)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, 35, 0)
	add_child(sun)

	rtx_manager = RTXManager.new()
	add_child(rtx_manager)
	rtx_manager.setup(world_env, sun)

func _setup_subsystems() -> void:
	track_system = TrackSystem.new()
	add_child(track_system)

	race_manager = RaceManager.new()
	add_child(race_manager)

	lan_multiplayer = LANMultiplayer.new()
	add_child(lan_multiplayer)

	hud = MainMenuHUD.new()
	add_child(hud)

	hud.start_race_requested.connect(_on_start_race)
	hud.toggle_rtx_requested.connect(_on_toggle_rtx)
	hud.host_lan_requested.connect(func(): lan_multiplayer.host_lan_match())
	hud.join_lan_requested.connect(func(ip: String): lan_multiplayer.join_lan_match(ip))
	hud.touch_use_item_pressed.connect(func():
		if is_instance_valid(player_kart):
			player_kart.touch_use_item = true
	)

	track_system.boost_pad_entered.connect(func():
		if is_instance_valid(player_kart):
			player_kart.apply_boost(1.6)
	)
	track_system.checkpoint_crossed.connect(func(_idx: int):
		if race_manager.has_launched:
			race_manager.checkpoints_passed = mini(3, race_manager.checkpoints_passed + 1)
	)
	track_system.item_box_touched.connect(_on_item_box_touched)
	track_system.finish_crossed.connect(_on_finish_crossed)

func _setup_camera() -> void:
	camera = Camera3D.new()
	camera.fov = 60.0
	camera.position = Vector3(0, 6, -10)
	add_child(camera)

func _on_toggle_rtx() -> void:
	var enabled := rtx_manager.toggle_rtx()
	hud.set_rtx_label(enabled)
	if is_instance_valid(player_kart):
		player_kart.set_rtx_lights(enabled)

func _on_start_race(mode_idx: int, level_id: String, cc: String) -> void:
	var mode := mode_idx as RaceManager.GameMode
	race_manager.start_race(mode, level_id, cc)
	track_system.build_circuit(level_id, cc == "Mirror")

	if is_instance_valid(player_kart):
		player_kart.queue_free()
	for ai in ai_racers:
		if is_instance_valid(ai):
			ai.queue_free()
	ai_racers.clear()

	player_kart = KartController.new()
	player_kart.cc_multiplier = race_manager.get_cc_multiplier()
	player_kart.item_triggered.connect(_on_use_held_item)
	add_child(player_kart)

	# Aparecer justo detrás del arco Salida/Meta (s = loop_length - 5.5) mirando hacia el arco
	var spawn := track_system.get_road_node_at_s(track_system.loop_length - 5.5)
	var spawn_pos: Vector3 = spawn["pos"]
	player_kart.position = spawn_pos + Vector3(0, 0.25, 0)
	player_kart.rotation.y = spawn["yaw"]
	player_kart.set_battle_mode(mode == RaceManager.GameMode.BALLOON_BATTLE)
	player_kart.set_rtx_lights(rtx_manager.rtx_enabled)

	if mode != RaceManager.GameMode.TIME_TRIAL:
		_spawn_ai_rivals(mode == RaceManager.GameMode.BALLOON_BATTLE)

	hud.show_gameplay()

func _spawn_ai_rivals(is_battle: bool) -> void:
	var palette := [Color.RED, Color.GREEN, Color.YELLOW, Color.MAGENTA, Color.ORANGE, Color.CYAN]
	for i in range(12):
		var ai := AIRacer.new()
		var row := i / 2
		var side := 1.0 if i % 2 == 0 else -1.0
		var start_s := track_system.loop_length - (10.5 + float(row) * 6.5)
		var node := track_system.get_road_node_at_s(start_s)
		var pos: Vector3 = node["pos"]
		var right: Vector3 = node["right"]
		add_child(ai)
		ai.setup("Bot #%d" % (i + 1), palette[i % palette.size()], start_s, side * 2.2, track_system, is_battle)
		ai.position = pos + right * (side * 2.2) + Vector3(0, 0.05, 0)
		ai.rotation.y = node["yaw"]
		ai_racers.append(ai)

func _on_item_box_touched(_box: Area3D, is_trap: bool) -> void:
	if is_trap:
		player_kart.trigger_spinout(0.95)
		if race_manager.current_mode == RaceManager.GameMode.BALLOON_BATTLE:
			if player_kart.pop_balloon() <= 0:
				race_manager.is_running = false
				hud.show_finish("¡Te quedaste sin globos!")
	else:
		race_manager.held_item = ItemSystem.get_random_item()

func _on_use_held_item() -> void:
	if race_manager.held_item == "":
		return
	var item := race_manager.held_item
	race_manager.held_item = ""
	if race_manager.current_mode == RaceManager.GameMode.TIME_TRIAL and item == "mushroom":
		race_manager.mushrooms_left = maxi(0, race_manager.mushrooms_left - 1)
		if race_manager.mushrooms_left > 0:
			race_manager.held_item = "mushroom"

	match item:
		"mushroom":
			player_kart.apply_boost(2.4)
		"star":
			player_kart.star_timer = 6.0
		"red_shell", "tnt_bomb":
			for ai in ai_racers:
				if ai.global_position.distance_to(player_kart.global_position) < 35.0:
					ai.spinout_timer = 1.2
					ai.track_s = fposmod(ai.track_s - 8.0, track_system.loop_length)
					if ai.pop_balloon() and race_manager.current_mode == RaceManager.GameMode.BALLOON_BATTLE:
						race_manager.battle_score += 1
					if item == "red_shell":
						break

func _on_finish_crossed() -> void:
	if not race_manager.is_running or race_manager.current_mode == RaceManager.GameMode.BALLOON_BATTLE:
		return

	if not race_manager.has_launched:
		race_manager.has_launched = true
		return

	if race_manager.checkpoints_passed >= 3:
		if race_manager.current_lap < race_manager.total_laps:
			race_manager.current_lap += 1
			race_manager.checkpoints_passed = 0
			track_system.reset_checkpoints()
		else:
			race_manager.is_running = false
			hud.show_finish("¡3 Vueltas Completadas en %.1fs!" % race_manager.elapsed_sec)

func _process(delta: float) -> void:
	if Input.is_action_just_pressed("toggle_rtx"):
		_on_toggle_rtx()

	if not race_manager.is_running or not is_instance_valid(player_kart):
		return

	race_manager.elapsed_sec += delta

	# Sincronizar controles táctiles Android Cel al kart
	player_kart.touch_steer = hud.touch_steer
	player_kart.touch_throttle = hud.touch_throttle
	player_kart.touch_brake = hud.touch_brake
	player_kart.touch_drift = hud.touch_drift

	var is_battle := race_manager.current_mode == RaceManager.GameMode.BALLOON_BATTLE
	var cc_mult := race_manager.get_cc_multiplier()
	var player_prog := float(race_manager.current_lap - 1) * track_system.loop_length + float(race_manager.checkpoints_passed) * (track_system.loop_length * 0.25)
	var ahead := 0
	for ai in ai_racers:
		ai.update_ai(delta, player_prog, is_battle, cc_mult)
		if ai.get_total_progress() > player_prog:
			ahead += 1

	# Cámara en tercera persona 360° suave 60 FPS
	var offset := (player_kart.global_transform.basis * Vector3(0, 4.4, -8.4))
	camera.position = camera.position.lerp(player_kart.position + offset, 1.0 - exp(-8.0 * delta))
	camera.look_at(player_kart.position + Vector3(0, 1.5, 0) + player_kart.global_transform.basis.z * 3.0)

	var extra := ""
	if is_battle:
		race_manager.battle_timer_sec = maxf(0.0, race_manager.battle_timer_sec - delta)
		extra = "BATALLA %ds | Globos: %d | Puntos: %d" % [ceil(race_manager.battle_timer_sec), player_kart.balloons_left, race_manager.battle_score]
		if race_manager.battle_timer_sec <= 0.0:
			race_manager.is_running = false
			hud.show_finish("¡Batalla Terminada! Puntos: %d" % race_manager.battle_score)
	elif race_manager.current_mode == RaceManager.GameMode.TIME_TRIAL:
		extra = "CONTRARRELOJ | Champiñones: %d" % race_manager.mushrooms_left

	hud.update_hud(int(absf(player_kart.current_speed) * 3.6), 1 + ahead, race_manager.current_lap, race_manager.checkpoints_passed, race_manager.held_item, extra)
