package io.powerdesk.mock_server_kotlin

import io.vertx.core.Future
import io.vertx.core.VerticleBase
import io.vertx.core.http.ServerWebSocket

class MainVerticle : VerticleBase() {

  private val market = MarketSimulator()
  private val clients = mutableSetOf<ServerWebSocket>()

  override fun start(): Future<*> {
    vertx.setPeriodic(TICK_MS) { tick() }

    return vertx.createHttpServer()
      .webSocketHandler { socket -> onConnect(socket) }
      .listen(PORT)
      .onSuccess { println("Kotlin mock server running on ws://localhost:$PORT") }
  }

  private fun onConnect(socket: ServerWebSocket) {
    clients += socket
    println("Client connected. Total: ${clients.size}")

    val snapshot = ServerMessage.Snapshot(market.currentTicks(now()))
    socket.writeTextMessage(snapshot.toJson().encode())

    socket.closeHandler {
      clients -= socket
      println("Client disconnected. Total: ${clients.size}")
    }
    socket.exceptionHandler { error ->
      println("Socket error: ${error.message}")
    }
  }

  private fun tick() {
    market.advance()
    val timestamp = now()

    broadcast(ServerMessage.Update(market.currentTicks(timestamp)))

    val trades = market.randomTrades(timestamp)
    if (trades.isNotEmpty()) {
      broadcast(ServerMessage.Trades(trades))
    }
  }

  private fun broadcast(message: ServerMessage) {
    val payload = message.toJson().encode()
    for (client in clients) {
      if (!client.isClosed) {
        client.writeTextMessage(payload)
      }
    }
  }

  private fun now(): Long = System.currentTimeMillis()

  companion object {
    private const val PORT = 8080
    private const val TICK_MS = 500L
  }
}
