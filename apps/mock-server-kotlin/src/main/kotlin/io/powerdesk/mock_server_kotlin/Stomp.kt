package io.powerdesk.mock_server_kotlin

private const val NULL_CHAR = '\u0000'

data class StompFrame(
    val command: String,
    val headers: Map<String, String> = emptyMap(),
    val body: String = "",
)

fun StompFrame.serialize(): String = buildString {
    append(command).append('\n')
    for ((key, value) in headers) {
        append(key).append(':').append(value).append('\n')
    }
    append('\n')
    append(body)
    append(NULL_CHAR)
}

fun parseFrames(data: String): List<StompFrame> =
    data.split(NULL_CHAR)
        .map { it.trimStart() }
        .filter { it.isNotEmpty() }
        .map { raw ->
            val head = raw.substringBefore("\n\n")
            val body = raw.substringAfter("\n\n", missingDelimiterValue = "")
            val lines = head.lines()
            val headers = lines.drop(1)
                .filter { ':' in it }
                .associate { line -> line.substringBefore(':') to line.substringAfter(':') }
            StompFrame(command = lines.first(), headers = headers, body = body)
        }
