extends Node3D
class_name TrackSystem

## REJH_KART - Sistema de Circuitos Cerrados (3 Vueltas: Donde Inicia, Termina)
## Con Hitbox de Suelo 3D Sólida (StaticBody3D), Rampas, Guardarraíles y Checkpoints Area3D

signal checkpoint_crossed(index: int)
signal boost_pad_entered()
signal item_box_touched(box: Area3D, is_trap: bool)
signal finish_crossed()

var level_id: String = "mountain_pass"
var loop_length: float = 480.0
var is_mirror: bool = false
var path_nodes: Array[Dictionary] = []
var checkpoint_mats: Array[StandardMaterial3D] = []
var checkpoint_passed_flags: Array[bool] = [false, false, false]
var checkpoint_count: int = 3

const ROAD_HALF_WIDTH := 5.6
const SAMPLE_COUNT := 200

const RAW_LOOPS := {
	"mountain_pass": [
		Vector3(0, 0, -28), Vector3(0, 0, 0), Vector3(0, 0.4, 46),
		Vector3(28, 4.5, 84), Vector3(72, 7.0, 74), Vector3(86, 3.2, 28),
		Vector3(60, 1.2, -6), Vector3(76, 4.5, -48), Vector3(45, 2.0, -80), Vector3(8, 0.4, -52)
	],
	"muddy_river": [
		Vector3(0, 0, -26), Vector3(0, 0, 0), Vector3(0, 0, 48),
		Vector3(-25, 1.5, 86), Vector3(-68, 2.6, 74), Vector3(-86, 1.2, 26),
		Vector3(-58, -0.4, -10), Vector3(-74, 2.0, -56), Vector3(-36, 1.4, -84), Vector3(-6, 0, -50)
	],
	"desert_canyon": [
		Vector3(0, 0, -40), Vector3(0, 0, 0), Vector3(0, 0, 58),
		Vector3(22, 2.5, 98), Vector3(68, 5.0, 95), Vector3(96, 3.5, 44),
		Vector3(88, 1.0, -16), Vector3(64, 3.0, -68), Vector3(22, 1.5, -84)
	],
	"city_port": [
		Vector3(0, 0, -28), Vector3(0, 0, 0), Vector3(0, 0, 60),
		Vector3(34, 0, 94), Vector3(36, 2.0, 56), Vector3(78, 3.5, 60),
		Vector3(100, 1.5, 10), Vector3(76, 0, -46), Vector3(38, 1.0, -36),
		Vector3(32, 0, -76), Vector3(2, 0, -54)
	],
	"centro_comercial_gp": [
		Vector3(0, 0, -24), Vector3(0, 0, 0), Vector3(0, 0, 52),
		Vector3(26, 4.5, 88), Vector3(70, 7.2, 74), Vector3(88, 4.0, 24),
		Vector3(60, 1.5, -18), Vector3(78, 2.5, -60), Vector3(36, 0.6, -80), Vector3(4, 0, -46)
	],
}

func build_circuit(p_level_id: String, p_mirror: bool = false) -> void:
	for child in get_children():
		child.queue_free()

	level_id = p_level_id
	is_mirror = p_mirror
	checkpoint_mats.clear()
	checkpoint_passed_flags = [false, false, false]

	match level_id:
		"muddy_river":
			loop_length = 520.0
		"desert_canyon":
			loop_length = 580.0
		"city_port":
			loop_length = 640.0
		"centro_comercial_gp":
			loop_length = 560.0
		_:
			loop_length = 480.0

	_generate_closed_loop_nodes()
	_build_solid_road_hitbox()
	_build_guardrails()
	_build_jump_ramps()
	_build_boost_pads()
	_build_checkpoints_and_finish()
	_build_item_boxes()

func _catmull_rom(p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, t: float) -> Vector3:
	var t2 := t * t
	var t3 := t2 * t
	return 0.5 * (
		(2.0 * p1) +
		(-p0 + p2) * t +
		(2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 +
		(-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
	)

func _generate_closed_loop_nodes() -> void:
	path_nodes.clear()
	var raw_arr: Array = RAW_LOOPS.get(level_id, RAW_LOOPS["mountain_pass"])
	var ctrl: Array[Vector3] = []
	for v in raw_arr:
		ctrl.append(Vector3(-v.x if is_mirror else v.x, v.y, v.z))

	var ctrl_count := ctrl.size()
	var dense: Array[Vector3] = []
	var dense_steps := 400
	var raw_perim := 0.0

	for i in range(dense_steps):
		var u := (float(i) / float(dense_steps)) * float(ctrl_count)
		var seg := int(floor(u)) % ctrl_count
		var local_t := u - floor(u)
		var p0 := ctrl[(seg - 1 + ctrl_count) % ctrl_count]
		var p1 := ctrl[seg]
		var p2 := ctrl[(seg + 1) % ctrl_count]
		var p3 := ctrl[(seg + 2) % ctrl_count]
		dense.append(_catmull_rom(p0, p1, p2, p3, local_t))

	# Buscar el punto más cercano al origen (recta de salida/meta) y medir perímetro
	var start_idx := 0
	var best_d := 1e9
	for i in range(dense_steps):
		var a := dense[i]
		var b := dense[(i + 1) % dense_steps]
		raw_perim += a.distance_to(b)
		var d := a.x * a.x + a.z * a.z
		if d < best_d:
			best_d = d
			start_idx = i

	var scale_xz := loop_length / maxf(1.0, raw_perim)
	var origin := dense[start_idx]

	var spaced: Array[Vector3] = []
	for i in range(SAMPLE_COUNT):
		var idx := (start_idx + int(round(float(i) * float(dense_steps) / float(SAMPLE_COUNT)))) % dense_steps
		var pt := dense[idx]
		spaced.append(Vector3((pt.x - origin.x) * scale_xz, pt.y - origin.y, (pt.z - origin.z) * scale_xz))

	var cum_s := 0.0
	for i in range(SAMPLE_COUNT):
		var curr := spaced[i]
		var prev := spaced[(i - 1 + SAMPLE_COUNT) % SAMPLE_COUNT]
		var nxt := spaced[(i + 1) % SAMPLE_COUNT]
		var tangent := (nxt - prev).normalized()
		var horiz := Vector2(tangent.x, tangent.z).normalized()
		var right := Vector3(horiz.y, 0.0, -horiz.x)
		var yaw := atan2(tangent.x, tangent.z)
		path_nodes.append({
			"pos": curr,
			"right": right,
			"yaw": yaw,
			"s": cum_s,
		})
		cum_s += curr.distance_to(nxt)

	loop_length = maxf(1.0, cum_s)

func get_road_node_at_s(raw_s: float) -> Dictionary:
	if path_nodes.is_empty():
		return {"pos": Vector3.ZERO, "right": Vector3.RIGHT, "yaw": 0.0, "s": 0.0}
	var s := fposmod(raw_s, loop_length)
	var exact := (s / loop_length) * float(SAMPLE_COUNT)
	var i0 := int(floor(exact)) % SAMPLE_COUNT
	var i1 := (i0 + 1) % SAMPLE_COUNT
	var frac := exact - floor(exact)
	var a := path_nodes[i0]
	var b := path_nodes[i1]
	var pos: Vector3 = a["pos"].lerp(b["pos"], frac)
	var right: Vector3 = (a["right"].lerp(b["right"], frac)).normalized()
	var yaw := lerp_angle(a["yaw"], b["yaw"], frac)
	return {"pos": pos, "right": right, "yaw": yaw, "s": s}

func reset_checkpoints() -> void:
	for i in range(checkpoint_mats.size()):
		checkpoint_passed_flags[i] = false
		var mat := checkpoint_mats[i]
		mat.albedo_color = Color(0.22, 0.74, 0.98)
		mat.emission = Color(0.1, 0.6, 0.95)

func _build_solid_road_hitbox() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	for i in range(SAMPLE_COUNT):
		var a := path_nodes[i]
		var b := path_nodes[(i + 1) % SAMPLE_COUNT]
		var pa: Vector3 = a["pos"]
		var ra: Vector3 = a["right"]
		var pb: Vector3 = b["pos"]
		var rb: Vector3 = b["right"]

		var va0 := pa - ra * ROAD_HALF_WIDTH
		var va1 := pa + ra * ROAD_HALF_WIDTH
		var vb0 := pb - rb * ROAD_HALF_WIDTH
		var vb1 := pb + rb * ROAD_HALF_WIDTH

		st.set_uv(Vector2(0, float(i)))
		st.add_vertex(va0)
		st.set_uv(Vector2(1, float(i)))
		st.add_vertex(va1)
		st.set_uv(Vector2(0, float(i + 1)))
		st.add_vertex(vb0)

		st.set_uv(Vector2(0, float(i + 1)))
		st.add_vertex(vb0)
		st.set_uv(Vector2(1, float(i)))
		st.add_vertex(va1)
		st.set_uv(Vector2(1, float(i + 1)))
		st.add_vertex(vb1)

	st.generate_normals()
	var road_mesh_inst := MeshInstance3D.new()
	road_mesh_inst.mesh = st.commit()

	var road_mat := StandardMaterial3D.new()
	if level_id == "centro_comercial_gp":
		road_mat.albedo_color = Color(0.86, 0.9, 0.94)
		road_mat.roughness = 0.22
	elif level_id == "muddy_river":
		road_mat.albedo_color = Color(0.24, 0.16, 0.12)
		road_mat.roughness = 0.18
	elif level_id == "desert_canyon":
		road_mat.albedo_color = Color(0.45, 0.32, 0.18)
		road_mat.roughness = 0.55
	else:
		road_mat.albedo_color = Color(0.16, 0.2, 0.26)
		road_mat.roughness = 0.35

	road_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	road_mat.metallic = 0.1
	road_mat.clearcoat_enabled = true
	road_mat.clearcoat = 0.75
	road_mat.clearcoat_roughness = 0.14
	road_mesh_inst.material_override = road_mat
	add_child(road_mesh_inst)

	# HITBOX FÍSICA REAL DE SUELO CERRADO (Trimesh StaticBody3D)
	road_mesh_inst.create_trimesh_collision()

func _build_guardrails() -> void:
	var rail_body := StaticBody3D.new()
	var rail_mat := StandardMaterial3D.new()
	rail_mat.albedo_color = Color(0.05, 0.75, 0.88) if level_id == "centro_comercial_gp" else Color(0.92, 0.22, 0.22)
	rail_mat.metallic = 0.55
	rail_mat.roughness = 0.25

	var step := 2
	var seg_len := (loop_length / float(SAMPLE_COUNT)) * float(step) + 0.6

	for i in range(0, SAMPLE_COUNT, step):
		var curr := path_nodes[i]
		var pos: Vector3 = curr["pos"]
		var right: Vector3 = curr["right"]
		var yaw: float = curr["yaw"]

		for side in [-1.0, 1.0]:
			var rail_pos := pos + right * (side * (ROAD_HALF_WIDTH + 0.35))
			var box_shape := BoxShape3D.new()
			box_shape.size = Vector3(0.4, 1.4, seg_len)
			var col := CollisionShape3D.new()
			col.shape = box_shape
			col.position = rail_pos + Vector3(0, 0.65, 0)
			col.rotation.y = yaw
			rail_body.add_child(col)

			var mesh_inst := MeshInstance3D.new()
			var bm := BoxMesh.new()
			bm.size = Vector3(0.32, 0.85, seg_len)
			mesh_inst.mesh = bm
			mesh_inst.material_override = rail_mat
			mesh_inst.position = rail_pos + Vector3(0, 0.42, 0)
			mesh_inst.rotation.y = yaw
			add_child(mesh_inst)

	add_child(rail_body)

func _build_jump_ramps() -> void:
	var ramp_mat := StandardMaterial3D.new()
	ramp_mat.albedo_color = Color(0.96, 0.62, 0.05)
	ramp_mat.emission_enabled = true
	ramp_mat.emission = Color(0.9, 0.45, 0.02)
	ramp_mat.emission_energy_multiplier = 1.2

	for frac in [0.18, 0.42, 0.66, 0.86]:
		var info := get_road_node_at_s(loop_length * frac)
		var pos: Vector3 = info["pos"]
		var ramp_body := StaticBody3D.new()
		ramp_body.position = pos + Vector3(0, 0.55, 0)
		ramp_body.rotation = Vector3(-0.22, info["yaw"], 0.0)

		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(5.4, 0.35, 7.2)
		col.shape = shape
		ramp_body.add_child(col)

		var mi := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = shape.size
		mi.mesh = bm
		mi.material_override = ramp_mat
		ramp_body.add_child(mi)
		add_child(ramp_body)

func _build_boost_pads() -> void:
	var pad_mat := StandardMaterial3D.new()
	pad_mat.albedo_color = Color(0.02, 0.75, 0.92)
	pad_mat.emission_enabled = true
	pad_mat.emission = Color(0.05, 0.85, 1.0)
	pad_mat.emission_energy_multiplier = 2.4

	for frac in [0.09, 0.21, 0.34, 0.48, 0.60, 0.72, 0.83, 0.93]:
		var info := get_road_node_at_s(loop_length * frac)
		var pos: Vector3 = info["pos"]
		var area := Area3D.new()
		area.position = pos + Vector3(0, 0.1, 0)
		area.rotation.y = info["yaw"]

		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(3.6, 0.6, 5.2)
		col.shape = shape
		area.add_child(col)

		var mi := MeshInstance3D.new()
		var pm := BoxMesh.new()
		pm.size = Vector3(3.6, 0.08, 5.2)
		mi.mesh = pm
		mi.material_override = pad_mat
		area.add_child(mi)

		area.body_entered.connect(func(body: Node3D):
			if body.is_in_group("player_kart"):
				boost_pad_entered.emit()
		)
		add_child(area)

func _build_checkpoints_and_finish() -> void:
	var fractions := [0.25, 0.50, 0.75]
	for idx in range(fractions.size()):
		var info := get_road_node_at_s(loop_length * fractions[idx])
		var pos: Vector3 = info["pos"]

		var gate := Area3D.new()
		gate.position = pos + Vector3(0, 2.5, 0)
		gate.rotation.y = info["yaw"]

		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(11.4, 5.0, 3.0)
		col.shape = shape
		gate.add_child(col)

		var bar := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(11.4, 0.55, 0.45)
		bar.mesh = bm
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.22, 0.74, 0.98)
		mat.emission_enabled = true
		mat.emission = Color(0.1, 0.6, 0.95)
		mat.emission_energy_multiplier = 2.0
		bar.material_override = mat
		bar.position.y = 2.6
		gate.add_child(bar)
		checkpoint_mats.append(mat)

		var cp_idx := idx
		gate.body_entered.connect(func(body: Node3D):
			if body.is_in_group("player_kart") and not checkpoint_passed_flags[cp_idx]:
				checkpoint_passed_flags[cp_idx] = true
				mat.albedo_color = Color(0.13, 0.85, 0.38)
				mat.emission = Color(0.1, 0.9, 0.4)
				checkpoint_crossed.emit(cp_idx)
		)
		add_child(gate)

	# Arco Único de Salida / Meta en s = 0 (Donde inicia, termina tras 3 vueltas)
	var sf_info := get_road_node_at_s(0.0)
	var sf_pos: Vector3 = sf_info["pos"]
	var fin := Area3D.new()
	fin.position = sf_pos + Vector3(0, 2.5, 0)
	fin.rotation.y = sf_info["yaw"]

	var f_col := CollisionShape3D.new()
	var f_shape := BoxShape3D.new()
	f_shape.size = Vector3(12.2, 6.0, 3.0)
	f_col.shape = f_shape
	fin.add_child(f_col)

	var arch := MeshInstance3D.new()
	var am := BoxMesh.new()
	am.size = Vector3(12.4, 1.4, 0.6)
	arch.mesh = am
	var fin_mat := StandardMaterial3D.new()
	fin_mat.albedo_color = Color(0.98, 0.8, 0.15)
	fin_mat.emission_enabled = true
	fin_mat.emission = Color(0.95, 0.72, 0.1)
	fin_mat.emission_energy_multiplier = 1.6
	arch.material_override = fin_mat
	arch.position.y = 3.2
	fin.add_child(arch)

	fin.body_entered.connect(func(body: Node3D):
		if body.is_in_group("player_kart"):
			finish_crossed.emit()
	)
	add_child(fin)

func _build_item_boxes() -> void:
	for row_idx in range(8):
		var frac := 0.06 + float(row_idx) * 0.115
		var info := get_road_node_at_s(loop_length * frac)
		var pos: Vector3 = info["pos"]
		var right: Vector3 = info["right"]

		for lane in [-2.8, 0.0, 2.8]:
			var box := ItemSystem.create_item_box_node(pos + right * lane, false)
			box.body_entered.connect(func(body: Node3D):
				if body.is_in_group("player_kart") and box.get_meta("active", true):
					box.set_meta("active", false)
					box.visible = false
					item_box_touched.emit(box, false)
					get_tree().create_timer(4.5).timeout.connect(func():
						if is_instance_valid(box):
							box.set_meta("active", true)
							box.visible = true
					)
			)
			add_child(box)

		# Caja Trampa ¿ Roja
		if row_idx == 1 or row_idx == 4:
			var ahead := get_road_node_at_s(loop_length * frac + 4.0)
			var trap := ItemSystem.create_item_box_node(ahead["pos"] + ahead["right"] * 1.4, true)
			trap.body_entered.connect(func(body: Node3D):
				if body.is_in_group("player_kart") and trap.visible:
					trap.visible = false
					item_box_touched.emit(trap, true)
			)
			add_child(trap)
