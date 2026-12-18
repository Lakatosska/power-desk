package io.powerdesk.mock_server_kotlin

enum class MarketArea { DE, FR, NL, AT }

enum class TradeSide(val wireName: String) {
  BUY("buy"),
  SELL("sell"),
}

data class PriceTick(
  val area: MarketArea,
  val price: Double,      // €/MWh
  val timestamp: Long,    // ms since epoch
)

data class Trade(
  val id: String,
  val area: MarketArea,
  val side: TradeSide,
  val price: Double,
  val volume: Double,     // MW
  val timestamp: Long,
)

sealed interface ServerMessage {
  data class Snapshot(val ticks: List<PriceTick>) : ServerMessage
  data class Update(val ticks: List<PriceTick>) : ServerMessage
  data class Trades(val trades: List<Trade>) : ServerMessage
}

