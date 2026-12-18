package io.powerdesk.mock_server_kotlin

import io.vertx.core.Future
import io.vertx.core.VerticleBase
import io.vertx.core.http.HttpServerOptions
import io.vertx.core.http.ServerWebSocket

class MainVerticle : VerticleBase() {

    private val market = MarketSimulator()

    // socket → (subscription id → destination)
    private val subscriptions = mutableMapOf<ServerWebSocket, MutableMap<String, String>>()
    private var nextMessageId = 1L

    override fun start(): Future<*> {
        vertx.setPeriodic(TICK_MS) { tick() }

        val options = HttpServerOptions().setWebSocketSubProtocols(STOMP_SUBPROTOCOLS)

        return vertx.createHttpServer(options)
            .webSocketHandler { socket -> onConnect(socket) }
            .listen(PORT)
            .onSuccess { println("Kotlin STOMP server running on ws://localhost:$PORT") }
    }

    private fun onConnect(socket: ServerWebSocket) {
        subscriptions[socket] = mutableMapOf()
        println("Client connected. Total: ${subscriptions.size}")

        socket.textMessageHandler { text ->
            for (frame in parseFrames(text)) {
                handleFrame(socket, frame)
            }
        }
        socket.closeHandler {
            subscriptions.remove(socket)
            println("Client disconnected. Total: ${subscriptions.size}")
        }
        socket.exceptionHandler { error ->
            println("Socket error: ${error.message}")
        }
    }

    private fun handleFrame(socket: ServerWebSocket, frame: StompFrame) {
        when (frame.command) {
            "CONNECT", "STOMP" ->
                socket.sendFrame(StompFrame("CONNECTED", mapOf("version" to "1.2", "heart-beat" to "0,0")))

            "SUBSCRIBE" -> {
                val id = frame.headers["id"]
                val destination = frame.headers["destination"]
                if (id == null || destination == null) {
                    socket.sendFrame(
                        StompFrame("ERROR", mapOf("message" to "SUBSCRIBE requires id and destination")),
                    )
                    return
                }
                subscriptions[socket]?.set(id, destination)
                if (destination == PRICES_DESTINATION) {
                    sendMessage(socket, id, destination, ServerMessage.Snapshot(market.currentTicks(now())))
                }
            }

            "UNSUBSCRIBE" ->
                frame.headers["id"]?.let { id -> subscriptions[socket]?.remove(id) }

            "DISCONNECT" -> {
                frame.headers["receipt"]?.let { receipt ->
                    socket.sendFrame(StompFrame("RECEIPT", mapOf("receipt-id" to receipt)))
                }
                socket.close()
            }

            else -> println("Unsupported STOMP command: ${frame.command}")
        }
    }

    private fun tick() {
        market.advance()
        val timestamp = now()

        publish(PRICES_DESTINATION, ServerMessage.Update(market.currentTicks(timestamp)))

        val trades = market.randomTrades(timestamp)
        if (trades.isNotEmpty()) {
            publish(TRADES_DESTINATION, ServerMessage.Trades(trades))
        }
    }

    private fun publish(destination: String, payload: ServerMessage) {
        for ((socket, socketSubscriptions) in subscriptions) {
            if (socket.isClosed) continue
            for ((subscriptionId, subscribedDestination) in socketSubscriptions) {
                if (subscribedDestination == destination) {
                    sendMessage(socket, subscriptionId, destination, payload)
                }
            }
        }
    }

    private fun sendMessage(
        socket: ServerWebSocket,
        subscriptionId: String,
        destination: String,
        payload: ServerMessage,
    ) {
        val headers = mapOf(
            "subscription" to subscriptionId,
            "destination" to destination,
            "message-id" to (nextMessageId++).toString(),
            "content-type" to "application/json",
        )
        socket.sendFrame(StompFrame("MESSAGE", headers, payload.toJson().encode()))
    }

    private fun ServerWebSocket.sendFrame(frame: StompFrame) {
        writeTextMessage(frame.serialize())
    }

    private fun now(): Long = System.currentTimeMillis()

    companion object {
        private const val PORT = 8080
        private const val TICK_MS = 500L
        private const val PRICES_DESTINATION = "/topic/prices"
        private const val TRADES_DESTINATION = "/topic/trades"
        private val STOMP_SUBPROTOCOLS = listOf("v12.stomp", "v11.stomp", "v10.stomp")
    }
}