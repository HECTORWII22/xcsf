extends Node
class_name DriftSystem

## REJH_KART - Sistema de Derrape y Mini-Turbo (Azul / Naranja)

signal spark_stage_changed(stage: String)
signal mini_turbo_released(boost_duration: float)

enum SparkStage { NONE, BLUE, ORANGE }

var is_drifting: bool = false
var drift_time: float = 0.0
var spark_stage: SparkStage = SparkStage.NONE

func update_drift(delta: float, wants_drift: bool, steering_input: float, speed: float) -> void:
	var turning_fast := absf(steering_input) > 0.08 and absf(speed) > 8.0
	if wants_drift and turning_fast:
		is_drifting = true
		drift_time += delta
		var next_stage := SparkStage.NONE
		if drift_time >= 2.0:
			next_stage = SparkStage.ORANGE
		elif drift_time >= 0.85:
			next_stage = SparkStage.BLUE

		if next_stage != spark_stage:
			spark_stage = next_stage
			spark_stage_changed.emit(get_stage_name())
	else:
		if is_drifting:
			if spark_stage == SparkStage.ORANGE:
				mini_turbo_released.emit(2.0)
			elif spark_stage == SparkStage.BLUE:
				mini_turbo_released.emit(1.0)
			reset_drift()

func reset_drift() -> void:
	is_drifting = false
	drift_time = 0.0
	if spark_stage != SparkStage.NONE:
		spark_stage = SparkStage.NONE
		spark_stage_changed.emit("none")

func get_stage_name() -> String:
	match spark_stage:
		SparkStage.ORANGE:
			return "orange"
		SparkStage.BLUE:
			return "blue"
		_:
			return "none"
