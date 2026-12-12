extends CharacterBody3D
class_name KartController

## REJH_KART - Controlador de Kart 3D (PC & Android Cel)
## Física arcade 60 FPS con detección de suelo (CharacterBody3D + RayCast3D),
## sistema de derrape, luces RTX, neón inferior y globos de batalla.

@export var base_max_speed: float = 28.0
@export var accel_rate: float = 16.0
@export var brake_rate: float = 24.0
@export var gravity: float = 26.0

var current_speed: float = 0.0
var steering_angle: float = 0.0
var boost_timer: float = 0.0
var star_timer: float = 0.0
var spinout_timer: float = 0.0
var cc_multiplier: float = 1.08

var drift_system: DriftSystem
var floor_ray: RayCast3D
var body_mesh: Node3D
var headlights: Array[SpotLight3D] = []
var underglow_light: OmniLight3D
var boost_flames: Node3D
var balloon_meshes: Array[MeshInstance3D] = []
var balloons_left: int = 3

# Controles táctiles (Android Cel) sumados al teclado/mando
var touch_throttle: float = 0.0
var touch_brake: float = 0.0
var touch_steer: float = 0.0
var touch_drift: bool = false
var touch_use_item: bool = false

signal item_triggered()

func _ready() -> void:
	add_to_group("player_kart")
	floor_snap_length = 0.65
	_build_kart_visual_and_collider()

	drift_system = DriftSystem.new()
	add_child(drift_system)
	drift_system.mini_turbo_released.connect(func(dur: float):
		boost_timer = maxf(boost_timer, dur)
	)

func _build_kart_visual_and_collider() -> void:
	# Hitbox principal del chasis
	var col := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(1.85, 0.9, 2.75)
	col.shape = box
	col.position = Vector3(0, 0.45, 0)
	add_child(col)

	# RayCast3D extra hacia abajo para asegurar contacto en rampas y curvas
	floor_ray = RayCast3D.new()
	floor_ray.target_position = Vector3(0, -1.6, 0)
	floor_ray.position = Vector3(0, 0.5, 0)
	floor_ray.enabled = true
	add_child(floor_ray)

	body_mesh = Node3D.new()
	add_child(body_mesh)

	var chassis_mat := StandardMaterial3D.new()
	chassis_mat.albedo_color = Color(0.02, 0.52, 0.92)
	chassis_mat.metallic = 0.55
	chassis_mat.roughness = 0.14
	chassis_mat.clearcoat_enabled = true
	chassis_mat.clearcoat = 1.0

	var chassis := MeshInstance3D.new()
	var cm := BoxMesh.new()
	cm.size = Vector3(1.6, 0.34, 2.6)
	chassis.mesh = cm
	chassis.material_override = chassis_mat
	chassis.position = Vector3(0, 0.38, 0)
	body_mesh.add_child(chassis)

	# Alerón frontal (+Z en dirección de avance)
	var nose := MeshInstance3D.new()
	var nm := BoxMesh.new()
	nm.size = Vector3(2.05, 0.25, 0.7)
	nose.mesh = nm
	nose.material_override = chassis_mat
	nose.position = Vector3(0, 0.35, 1.18)
	body_mesh.add_child(nose)

	# Piloto estilizado + casco
	var driver := MeshInstance3D.new()
	var dm := SphereMesh.new()
	dm.radius = 0.34
	driver.mesh = dm
	driver.position = Vector3(0, 1.05, -0.2)
	body_mesh.add_child(driver)

	# 4 Llantas negras con rines dorados
	var tire_mat := StandardMaterial3D.new()
	tire_mat.albedo_color = Color(0.06, 0.08, 0.12)
	tire_mat.roughness = 0.85
	for wp in [Vector3(-1.0, 0.38, 0.8), Vector3(1.0, 0.38, 0.8), Vector3(-1.05, 0.44, -1.05), Vector3(1.05, 0.44, -1.05)]:
		var wheel := MeshInstance3D.new()
		var wm := CylinderMesh.new()
		wm.top_radius = 0.4
		wm.bottom_radius = 0.4
		wm.height = 0.36
		wheel.mesh = wm
		wheel.rotation.z = PI / 2.0
		wheel.position = wp
		wheel.material_override = tire_mat
		body_mesh.add_child(wheel)

	# Faros delanteros RTX SpotLight3D
	headlights.clear()
	for hx in [-0.62, 0.62]:
		var spot := SpotLight3D.new()
		spot.position = Vector3(hx, 0.55, 1.45)
		spot.rotation_degrees = Vector3(-8, 180, 0) # apunta hacia +Z
		spot.light_color = Color(1.0, 0.98, 0.88)
		spot.light_energy = 5.5
		spot.spot_range = 42.0
		spot.spot_angle = 36.0
		spot.shadow_enabled = false
		body_mesh.add_child(spot)
		headlights.append(spot)

	# Neón inferior RTX
	underglow_light = OmniLight3D.new()
	underglow_light.position = Vector3(0, 0.28, 0)
	underglow_light.light_color = Color(0.05, 0.72, 1.0)
	underglow_light.light_energy = 2.2
	underglow_light.omni_range = 6.5
	body_mesh.add_child(underglow_light)

	# Flamas Nitro Traseras
	boost_flames = Node3D.new()
	boost_flames.position = Vector3(0, 0.52, -1.55)
	boost_flames.visible = false
	var f_mat := StandardMaterial3D.new()
	f_mat.albedo_color = Color(0.1, 0.88, 1.0)
	f_mat.emission_enabled = true
	f_mat.emission = Color(0.1, 0.9, 1.0)
	f_mat.emission_energy_multiplier = 3.0
	for fx in [-0.45, 0.45]:
		var f := MeshInstance3D.new()
		var fm := ConeMesh.new()
		fm.bottom_radius = 0.28
		fm.height = 1.1
		f.mesh = fm
		f.rotation.x = -PI / 2.0
		f.position = Vector3(fx, 0, -0.45)
		f.material_override = f_mat
		boost_flames.add_child(f)
	body_mesh.add_child(boost_flames)

	_setup_balloons()

func _setup_balloons() -> void:
	var colors := [Color(0.95, 0.25, 0.25), Color(0.22, 0.52, 0.98), Color(0.98, 0.82, 0.1)]
	for i in range(3):
		var b := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.3
		b.mesh = sm
		var mat := StandardMaterial3D.new()
		mat.albedo_color = colors[i]
		mat.roughness = 0.15
		mat.emission_enabled = true
		mat.emission = colors[i]
		mat.emission_energy_multiplier = 0.35
		b.material_override = mat
		b.position = Vector3((i - 1) * 0.48, 2.05, -1.05)
		b.visible = false
		body_mesh.add_child(b)
		balloon_meshes.append(b)

func set_battle_mode(enabled: bool) -> void:
	balloons_left = 3
	for b in balloon_meshes:
		b.visible = enabled

func pop_balloon() -> int:
	if balloons_left <= 0:
		return 0
	balloons_left -= 1
	balloon_meshes[balloons_left].visible = false
	return balloons_left

func set_rtx_lights(enabled: bool) -> void:
	for h in headlights:
		h.light_energy = 5.5 if enabled else 0.0
	if underglow_light:
		underglow_light.light_energy = 2.2 if enabled else 0.0

func apply_boost(seconds: float) -> void:
	boost_timer = maxf(boost_timer, seconds)

func trigger_spinout(seconds: float) -> void:
	if star_timer <= 0.0:
		spinout_timer = seconds

func _physics_process(delta: float) -> void:
	var throttle := clampf(Input.get_action_strength("accelerate") + touch_throttle, 0.0, 1.0)
	var brake_in := clampf(Input.get_action_strength("brake") + touch_brake, 0.0, 1.0)
	var steer_in := clampf(Input.get_action_strength("steer_right") - Input.get_action_strength("steer_left") + touch_steer, -1.0, 1.0)
	var wants_drift := Input.is_action_pressed("drift") or touch_drift

	if Input.is_action_just_pressed("use_item") or touch_use_item:
		touch_use_item = false
		item_triggered.emit()

	if spinout_timer > 0.0:
		spinout_timer -= delta
		body_mesh.rotation.y += 12.0 * delta
		current_speed = lerpf(current_speed, 2.0, 4.0 * delta)
	else:
		body_mesh.rotation.y = lerpf(body_mesh.rotation.y, 0.0, 12.0 * delta)

	var max_spd := base_max_speed * cc_multiplier
	if boost_timer > 0.0:
		boost_timer -= delta
		max_spd *= 1.32
		current_speed = minf(max_spd, current_speed + 24.0 * delta)
	elif star_timer > 0.0:
		star_timer -= delta
		max_spd *= 1.25
		current_speed = minf(max_spd, current_speed + 20.0 * delta)
	elif throttle > 0.0:
		current_speed = minf(max_spd, current_speed + accel_rate * throttle * delta)
	elif brake_in > 0.0:
		current_speed = maxf(-8.0, current_speed - brake_rate * brake_in * delta)
	else:
		current_speed = move_toward(current_speed, 0.0, 4.0 * delta)

	boost_flames.visible = boost_timer > 0.0 or star_timer > 0.0

	drift_system.update_drift(delta, wants_drift, steer_in, current_speed)
	var steer_mult := 1.65 if drift_system.is_drifting else 1.0
	steering_angle = lerpf(steering_angle, -steer_in * 0.9 * steer_mult, 10.0 * delta)
	rotation.y += steering_angle * (current_speed / 12.0) * delta

	var forward_dir := global_transform.basis.z
	velocity.x = forward_dir.x * current_speed
	velocity.z = forward_dir.z * current_speed

	if is_on_floor() or floor_ray.is_colliding():
		velocity.y = maxf(velocity.y, -0.5)
	else:
		velocity.y -= gravity * delta

	move_and_slide()

	# Inclinación visual de suspensión y derrape
	body_mesh.rotation.z = lerpf(body_mesh.rotation.z, -steering_angle * (0.45 if drift_system.is_drifting else 0.25), 8.0 * delta)
