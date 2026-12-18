package io.powerdesk.mock_server_kotlin

import io.vertx.core.json.JsonArray
import io.vertx.core.json.JsonObject
import io.vertx.kotlin.core.json.jsonObjectOf

fun PriceTick.toJson(): JsonObject = jsonObjectOf(
  "area" to area.name,
  "price" to price,
  "timestamp" to timestamp,
)

fun Trade.toJson(): JsonObject = jsonObjectOf(
  "id" to id,
  "area" to area.name,
  "side" to side.wireName,
  "price" to price,
  "volume" to volume,
  "timestamp" to timestamp,
)

fun ServerMessage.toJson(): JsonObject = when (this) {
  is ServerMessage.Snapshot -> jsonObjectOf(
    "type" to "snapshot",
    "ticks" to JsonArray(ticks.map { it.toJson() }),
  )
  is ServerMessage.Update -> jsonObjectOf(
    "type" to "update",
    "ticks" to JsonArray(ticks.map { it.toJson() }),
  )
  is ServerMessage.Trades -> jsonObjectOf(
    "type" to "trades",
    "trades" to JsonArray(trades.map { it.toJson() }),
  )
}

