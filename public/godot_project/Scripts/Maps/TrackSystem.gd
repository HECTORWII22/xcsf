extends Node3D
class_name TrackSystem

## REJH_KART - Sistema de Circuitos con Hitbox de Suelo 3D Sólida (StaticBody3D),
## Rampas con Colisión, Guardarraíles y Checkpoints Area3D

signal checkpoint_crossed(index: int)
signal boost_pad_entered()
signal item_box_touched(box: Area3D, is_trap: bool)
signal finish_crossed()

var level_id: String = "mountain_pass"
var track_length: float = 650.0
var is_mirror: bool = false
var path_nodes: PackedVector3Array = PackedVector3Array()
var checkpoint_count: int = 3

const TRACK_START_Z := -70.0
const ROAD_HALF_WIDTH := 5.6

func build_circuit(p_level_id: String, p_mirror: bool = false) -> void:
	for child in get_children():
		child.queue_free()

	level_id = p_level_id
	is_mirror = p_mirror
	match level_id:
		"muddy_river":
			track_length = 750.0
		"desert_canyon":
			track_length = 900.0
		"city_port":
			track_length = 1100.0
		"centro_comercial_gp":
			track_length = 950.0
		_:
			track_length = 600.0

	_generate_spline_nodes()
	_build_solid_road_hitbox()
	_build_guardrails()
	_build_jump_ramps()
	_build_boost_pads()
	_build_checkpoints_and_finish()
	_build_item_boxes()

func _generate_spline_nodes() -> void:
	path_nodes.clear()
	var total_end := track_length + 80.0
	var segments := 130
	var anchor := _sample_curve(0.0)

	for i in range(segments + 1):
		var z := lerpf(TRACK_START_Z, total_end, float(i) / float(segments))
		if z <= 0.0:
			path_nodes.append(Vector3(anchor.x, anchor.y, z))
		else:
			var progress := clampf(z / total_end, 0.0, 1.0)
			var pt := _sample_curve(progress)
			path_nodes.append(Vector3(pt.x, pt.y, z))

func _sample_curve(progress: float) -> Vector2:
	var i_float := progress * 100.0
	var x := sin(i_float * 0.15) * 8.0 + cos(i_float * 0.08) * 5.0
	var y := 0.0

	if level_id == "centro_comercial_gp":
		if progress < 0.22:
			x = sin(progress * PI * 2.0) * 3.5
			y = 0.0
		elif progress < 0.5:
			var p := (progress - 0.22) / 0.28
			x = sin(p * PI * 1.5) * 12.0
			y = sin(p * PI) * 7.5
		elif progress < 0.8:
			var p := (progress - 0.5) / 0.3
			x = -sin(p * PI * 2.0) * 14.0
			y = cos(p * PI) * 2.5 + 2.5
		else:
			var p := (progress - 0.8) / 0.2
			x = sin(p * PI) * 7.0 * (1.0 - p)
			y = 0.0
	elif level_id == "mountain_pass":
		y = sin(i_float * 0.12) * 6.0 + sin(i_float * 0.3) * 2.0
	elif level_id == "muddy_river":
		y = sin(i_float * 0.2) * 2.5
	elif level_id == "desert_canyon":
		y = cos(i_float * 0.1) * 4.0

	if is_mirror:
		x = -x
	return Vector2(x, y)

func get_road_node_at_z(z: float) -> Dictionary:
	if path_nodes.is_empty():
		return {"pos": Vector3(0, 0, z), "yaw": 0.0}
	var total_end := track_length + 80.0
	var t := clampf((z - TRACK_START_Z) / maxf(1.0, total_end - TRACK_START_Z), 0.0, 1.0)
	var exact := t * float(path_nodes.size() - 1)
	var i0 := int(floor(exact))
	var i1 := mini(path_nodes.size() - 1, i0 + 1)
	var frac := exact - float(i0)
	var p0 := path_nodes[i0]
	var p1 := path_nodes[i1]
	var pos := p0.lerp(p1, frac)
	var dir := p1 - p0
	var yaw := atan2(dir.x, maxf(0.1, dir.z))
	return {"pos": pos, "yaw": yaw}

func _build_solid_road_hitbox() -> void:
	# Genera la malla 3D del asfalto + faldones laterales y crea colisión Trimesh StaticBody3D real
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	for i in range(path_nodes.size() - 1):
		var a := path_nodes[i]
		var b := path_nodes[i + 1]
		var va0 := Vector3(a.x - ROAD_HALF_WIDTH, a.y, a.z)
		var va1 := Vector3(a.x + ROAD_HALF_WIDTH, a.y, a.z)
		var vb0 := Vector3(b.x - ROAD_HALF_WIDTH, b.y, b.z)
		var vb1 := Vector3(b.x + ROAD_HALF_WIDTH, b.y, b.z)

		# Superficie drivable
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

	road_mat.metallic = 0.1
	road_mat.clearcoat_enabled = true
	road_mat.clearcoat = 0.75
	road_mat.clearcoat_roughness = 0.14
	road_mesh_inst.material_override = road_mat
	add_child(road_mesh_inst)

	# HITBOX FÍSICA REAL DE SUELO (Trimesh StaticBody3D)
	road_mesh_inst.create_trimesh_collision()

func _build_guardrails() -> void:
	var rail_body := StaticBody3D.new()
	var rail_mat := StandardMaterial3D.new()
	rail_mat.albedo_color = Color(0.05, 0.75, 0.88) if level_id == "centro_comercial_gp" else Color(0.92, 0.22, 0.22)
	rail_mat.metallic = 0.55
	rail_mat.roughness = 0.25

	for i in range(0, path_nodes.size() - 1, 2):
		var curr := path_nodes[i]
		for side in [-1.0, 1.0]:
			var box_shape := BoxShape3D.new()
			box_shape.size = Vector3(0.4, 1.4, 6.2)
			var col := CollisionShape3D.new()
			col.shape = box_shape
			col.position = Vector3(curr.x + side * (ROAD_HALF_WIDTH + 0.35), curr.y + 0.65, curr.z)
			rail_body.add_child(col)

			var mesh_inst := MeshInstance3D.new()
			var bm := BoxMesh.new()
			bm.size = Vector3(0.35, 0.85, 6.2)
			mesh_inst.mesh = bm
			mesh_inst.material_override = rail_mat
			mesh_inst.position = Vector3(curr.x + side * (ROAD_HALF_WIDTH + 0.35), curr.y + 0.42, curr.z)
			add_child(mesh_inst)

	add_child(rail_body)

func _build_jump_ramps() -> void:
	var ramp_mat := StandardMaterial3D.new()
	ramp_mat.albedo_color = Color(0.96, 0.62, 0.05)
	ramp_mat.emission_enabled = true
	ramp_mat.emission = Color(0.9, 0.45, 0.02)
	ramp_mat.emission_energy_multiplier = 1.2

	for z_dist in [165.0, 345.0, 535.0, 735.0]:
		if z_dist > track_length - 45.0:
			continue
		var info := get_road_node_at_z(z_dist)
		var pos: Vector3 = info["pos"]
		var ramp_body := StaticBody3D.new()
		ramp_body.position = Vector3(pos.x, pos.y + 0.55, z_dist)
		ramp_body.rotation = Vector3(-0.22, info["yaw"] * 0.7, 0.0)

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

	for z_dist in [80.0, 180.0, 280.0, 380.0, 500.0, 620.0, 740.0, 860.0]:
		if z_dist > track_length - 35.0:
			continue
		var info := get_road_node_at_z(z_dist)
		var pos: Vector3 = info["pos"]
		var area := Area3D.new()
		area.position = Vector3(pos.x, pos.y + 0.1, z_dist)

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
		var z_dist := track_length * fractions[idx]
		var info := get_road_node_at_z(z_dist)
		var pos: Vector3 = info["pos"]

		var gate := Area3D.new()
		gate.position = Vector3(pos.x, pos.y + 2.5, z_dist)

		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(11.0, 5.0, 2.0)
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

		var cp_idx := idx
		gate.body_entered.connect(func(body: Node3D):
			if body.is_in_group("player_kart"):
				mat.albedo_color = Color(0.13, 0.85, 0.38)
				mat.emission = Color(0.1, 0.9, 0.4)
				checkpoint_crossed.emit(cp_idx)
		)
		add_child(gate)

	# Meta Final
	var fin_info := get_road_node_at_z(track_length)
	var fin_pos: Vector3 = fin_info["pos"]
	var fin := Area3D.new()
	fin.position = Vector3(fin_pos.x, fin_pos.y + 2.5, track_length)
	var f_col := CollisionShape3D.new()
	var f_shape := BoxShape3D.new()
	f_shape.size = Vector3(12.0, 6.0, 3.0)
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
	for z_dist in [60.0, 150.0, 250.0, 360.0, 480.0, 610.0, 740.0, 880.0]:
		if z_dist > track_length - 30.0:
			continue
		var info := get_road_node_at_z(z_dist)
		var pos: Vector3 = info["pos"]
		for lane in [-2.8, 0.0, 2.8]:
			var box := ItemSystem.create_item_box_node(Vector3(pos.x + lane, pos.y, z_dist), false)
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
		if int(z_dist) % 300 == 150:
			var trap := ItemSystem.create_item_box_node(Vector3(pos.x + 1.4, pos.y, z_dist + 3.5), true)
			trap.body_entered.connect(func(body: Node3D):
				if body.is_in_group("player_kart") and trap.visible:
					trap.visible = false
					item_box_touched.emit(trap, true)
			)
			add_child(trap)
