package bingo

import io.ktor.server.application.Application
import io.ktor.server.engine.embeddedServer
import io.ktor.server.netty.Netty

fun main() {
    createServer(8080).start(wait = true)
}

internal fun createServer(port: Int) = embeddedServer(Netty, host = "127.0.0.1", port = port, module = Application::module)

fun Application.module() {
    // The room tickets will register their routes here.
}
