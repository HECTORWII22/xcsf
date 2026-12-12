extends Node
class_name ItemSystem

## REJH_KART - Sistema de Objetos, Cajas (?) y Cajas Trampa (¿)

const ITEM_NAMES := {
	"mushroom": "Champiñón Turbo",
	"red_shell": "Caparazón Rojo",
	"banana": "Plátano",
	"star": "Estrella",
	"lightning": "Rayo",
	"tnt_bomb": "Bomba TNT",
	"fake_box": "Caja Trampa ¿"
}

static func get_random_item() -> String:
	var keys := ITEM_NAMES.keys()
	return keys[randi() % keys.size()]

static func create_item_box_node(pos: Vector3, is_trap: bool = false) -> Area3D:
	var area := Area3D.new()
	area.position = pos + Vector3(0.0, 1.15, 0.0)
	area.set_meta("is_trap", is_trap)
	area.set_meta("active", true)

	var shape := CollisionShape3D.new()
	var box_col := BoxShape3D.new()
	box_col.size = Vector3(1.5, 1.5, 1.5)
	shape.shape = box_col
	area.add_child(shape)

	var mesh := MeshInstance3D.new()
	var cube := BoxMesh.new()
	cube.size = Vector3(1.2, 1.2, 1.2)
	mesh.mesh = cube

	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.95, 0.15, 0.25, 0.92) if is_trap else Color(0.15, 0.78, 1.0, 0.9)
	mat.emission_enabled = true
	mat.emission = Color(0.95, 0.2, 0.3) if is_trap else Color(0.2, 0.85, 1.0)
	mat.emission_energy_multiplier = 1.8
	mat.metallic = 0.4
	mat.roughness = 0.12
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mesh.material_override = mat
	area.add_child(mesh)

	return area
