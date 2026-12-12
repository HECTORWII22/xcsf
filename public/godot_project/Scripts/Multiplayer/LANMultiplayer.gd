extends Node
class_name LANMultiplayer

## REJH_KART - Multijugador LAN (PC <-> PC / Android Wi-Fi Local con ENet)

signal connection_status_changed(status_text: String)

const DEFAULT_PORT := 7777

func host_lan_match(port: int = DEFAULT_PORT) -> void:
	var peer := ENetMultiplayerPeer.new()
	var err := peer.create_server(port, 4)
	if err == OK:
		multiplayer.multiplayer_peer = peer
		connection_status_changed.emit("Servidor LAN activo en puerto %d" % port)
	else:
		connection_status_changed.emit("Error al crear sala LAN (%d)" % err)

func join_lan_match(ip: String, port: int = DEFAULT_PORT) -> void:
	var peer := ENetMultiplayerPeer.new()
	var err := peer.create_client(ip, port)
	if err == OK:
		multiplayer.multiplayer_peer = peer
		connection_status_changed.emit("Conectando a %s:%d..." % [ip, port])
	else:
		connection_status_changed.emit("Error al conectar LAN (%d)" % err)
