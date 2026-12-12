extends Node
class_name RaceManager

## REJH_KART - Gestor de Modos de Juego, 3 Vueltas en Circuito Cerrado, Checkpoints y Posiciones

enum GameMode { GRAND_PRIX, VS_RACE, TIME_TRIAL, BALLOON_BATTLE, LAN }

signal hud_updated(data: Dictionary)
signal race_finished(summary: Dictionary)

var current_mode: GameMode = GameMode.GRAND_PRIX
var current_cc: String = "150cc"
var current_level_id: String = "mountain_pass"

var elapsed_sec: float = 0.0
var battle_timer_sec: float = 75.0
var battle_score: int = 0
var current_lap: int = 1
var total_laps: int = 3
var has_launched: bool = false
var checkpoints_passed: int = 0
var mushrooms_left: int = 3
var held_item: String = ""
var is_running: bool = false

func get_cc_multiplier() -> float:
	match current_cc:
		"50cc":
			return 0.80
		"100cc":
			return 0.94
		"Mirror":
			return 1.10
		_:
			return 1.08

func start_race(mode: GameMode, level_id: String, cc: String) -> void:
	current_mode = mode
	current_level_id = level_id
	current_cc = cc
	elapsed_sec = 0.0
	battle_timer_sec = 75.0
	battle_score = 0
	current_lap = 1
	total_laps = 3
	has_launched = false
	checkpoints_passed = 0
	mushrooms_left = 3 if mode == GameMode.TIME_TRIAL else 0
	held_item = "mushroom" if mode == GameMode.TIME_TRIAL else ""
	is_running = true
