extends Node3D
class_name AIRacer

## REJH_KART - Rival controlado por IA en circuito cerrado de 3 vueltas

var driver_name: String = "Bot GP"
var track_s: float = 0.0
var lap: int = 1
var has_launched: bool = false
var lateral_offset: float = 0.0
var base_speed: float = 20.0
var spinout_timer: float = 0.0
var balloons_left: int = 3
var balloon_nodes: Array[MeshInstance3D] = []
var track_ref: TrackSystem

func setup(p_name: String, color: Color, start_s: float, start_x: float, track: TrackSystem, battle_mode: bool) -> void:
	driver_name = p_name
	track_s = start_s
	lap = 1
	has_launched = false
	lateral_offset = start_x
	base_speed = randf_range(17.5, 24.5)
	track_ref = track

	var body := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(1.5, 0.36, 2.3)
	body.mesh = bm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.metallic = 0.5
	mat.roughness = 0.18
	mat.clearcoat_enabled = true
	mat.clearcoat = 0.9
	body.material_override = mat
	body.position.y = 0.4
	add_child(body)

	var b_colors := [Color(0.95, 0.25, 0.25), Color(0.22, 0.52, 0.98), Color(0.98, 0.82, 0.1)]
	for i in range(3):
		var b := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.28
		b.mesh = sm
		var bmat := StandardMaterial3D.new()
		bmat.albedo_color = b_colors[i]
		b.material_override = bmat
		b.position = Vector3((i - 1) * 0.45, 1.95, -0.9)
		b.visible = battle_mode
		add_child(b)
		balloon_nodes.append(b)

func pop_balloon() -> bool:
	if balloons_left <= 0:
		return false
	balloons_left -= 1
	balloon_nodes[balloons_left].visible = false
	if balloons_left == 0:
		visible = false
	return true

func get_total_progress() -> float:
	if not has_launched:
		return -(track_ref.loop_length - track_s)
	return float(lap - 1) * track_ref.loop_length + track_s

func update_ai(delta: float, player_prog: float, is_battle: bool, cc_mult: float) -> void:
	if is_battle and balloons_left <= 0:
		return

	if spinout_timer > 0.0:
		spinout_timer -= delta
		rotation.y += 10.0 * delta

	var speed := (4.0 if spinout_timer > 0.0 else base_speed * cc_mult)
	var dist_to_player := get_total_progress() - player_prog
	if dist_to_player < -30.0:
		speed *= 1.18
	elif dist_to_player > 40.0:
		speed *= 0.88

	track_s += speed * delta
	if track_s >= track_ref.loop_length:
		track_s -= track_ref.loop_length
		if not has_launched:
			has_launched = true
		else:
			lap += 1

	var node := track_ref.get_road_node_at_s(track_s)
	var pos: Vector3 = node["pos"]
	var right: Vector3 = node["right"]
	var target_lane := sin(Time.get_ticks_msec() * 0.0014 + track_s * 0.04) * 2.2
	lateral_offset = lerpf(lateral_offset, target_lane, 2.0 * delta)
	position = pos + right * lateral_offset + Vector3(0, 0.04, 0)
	if spinout_timer <= 0.0:
		rotation.y = lerp_angle(rotation.y, node["yaw"], 10.0 * delta)
