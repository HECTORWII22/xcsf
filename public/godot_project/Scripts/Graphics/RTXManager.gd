extends Node
class_name RTXManager

## REJH_KART - Gestor RTX en Godot 4.3 (PC Forward+ SDFGI/SSR/Bloom & Android Mobile 60 FPS)

var rtx_enabled: bool = true
var world_env: WorldEnvironment
var sun_light: DirectionalLight3D

func setup(p_env: WorldEnvironment, p_sun: DirectionalLight3D) -> void:
	world_env = p_env
	sun_light = p_sun
	apply_rtx_settings()

func toggle_rtx() -> bool:
	rtx_enabled = not rtx_enabled
	apply_rtx_settings()
	return rtx_enabled

func apply_rtx_settings() -> void:
	if not world_env or not world_env.environment:
		return

	var env := world_env.environment
	var is_mobile := OS.has_feature("mobile") or OS.has_feature("android")

	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.15 if rtx_enabled else 1.0
	env.glow_enabled = rtx_enabled
	env.glow_intensity = 0.65
	env.glow_bloom = 0.25

	# En PC Vulkan Forward+ activamos trazado global SDFGI, SSR y SSAO;
	# en Celular Android mantenemos Glow + ACES + Clearcoat para 60 FPS estables.
	env.sdfgi_enabled = rtx_enabled and not is_mobile
	env.ssr_enabled = rtx_enabled and not is_mobile
	env.ssao_enabled = rtx_enabled and not is_mobile

	if sun_light:
		sun_light.shadow_enabled = rtx_enabled
		sun_light.light_energy = 1.65 if rtx_enabled else 1.25
