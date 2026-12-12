extends Node3D
class_name AIRacer

## REJH_KART - Rival controlado por IA con seguimiento de spline y globos

var driver_name: String = "Bot GP"
var progress_z: float = -10.0
var lateral_offset: float = 0.0
var base_speed: float = 20.0
var spinout_timer: float = 0.0
var balloons_left: int = 3
var balloon_nodes: Array[MeshInstance3D] = []
var track_ref: TrackSystem

func setup(p_name: String, color: Color, start_z: float, start_x: float, track: TrackSystem, battle_mode: bool) -> void:
	driver_name = p_name
	progress_z = start_z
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

func update_ai(delta: float, player_z: float, is_battle: bool, cc_mult: float) -> void:
	if is_battle and balloons_left <= 0:
		return

	if spinout_timer > 0.0:
		spinout_timer -= delta
		rotation.y += 10.0 * delta

	var speed := (4.0 if spinout_timer > 0.0 else base_speed * cc_mult)
	if progress_z < player_z - 25.0:
		speed *= 1.18
	elif progress_z > player_z + 35.0:
		speed *= 0.88

	progress_z += speed * delta
	if is_battle and progress_z >= track_ref.track_length - 10.0:
		progress_z = 10.0

	var node := track_ref.get_road_node_at_z(progress_z)
	var pos: Vector3 = node["pos"]
	var target_lane := sin(Time.get_ticks_msec() * 0.0014 + progress_z * 0.04) * 2.2
	lateral_offset = lerpf(lateral_offset, target_lane, 2.0 * delta)
	position = Vector3(pos.x + lateral_offset, pos.y + 0.04, progress_z)
	if spinout_timer <= 0.0:
		rotation.y = node["yaw"]
