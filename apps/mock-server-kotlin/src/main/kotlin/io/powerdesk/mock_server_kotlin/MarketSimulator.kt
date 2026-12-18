package io.powerdesk.mock_server_kotlin

import kotlin.math.round
import kotlin.random.Random

class MarketSimulator(
  private val areas: List<MarketArea> = MarketArea.entries,
  initialPrice: Double = 80.0,
  private val maxTradesPerTick: Int = 100,
) {
  private val prices: MutableMap<MarketArea, Double> =
    areas.associateWith { initialPrice }.toMutableMap()
  private var nextTradeId = 1L

  fun currentTicks(timestamp: Long): List<PriceTick> =
    prices.map { (area, price) -> PriceTick(area, price, timestamp) }

  fun advance() {
    for (area in areas) {
      prices[area] = nextPrice(prices.getValue(area))
    }
  }

  fun randomTrades(timestamp: Long): List<Trade> =
    List(Random.nextInt(maxTradesPerTick + 1)) {
      val area = areas.random()
      Trade(
        id = (nextTradeId++).toString(),
        area = area,
        side = if (Random.nextBoolean()) TradeSide.BUY else TradeSide.SELL,
        price = roundTo2(prices.getValue(area) + Random.nextDouble() - 0.5),
        volume = round(Random.nextDouble() * 500) / 10,
        timestamp = timestamp,
      )
    }

  private fun nextPrice(current: Double): Double =
    roundTo2(current + (Random.nextDouble() - 0.5) * 4)

  private fun roundTo2(value: Double): Double = round(value * 100) / 100
}

