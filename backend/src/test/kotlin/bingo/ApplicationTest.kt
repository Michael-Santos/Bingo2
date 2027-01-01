package bingo

import io.ktor.client.request.get
import io.ktor.http.HttpStatusCode
import io.ktor.server.testing.testApplication
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class ApplicationTest {
    @Test
    fun `given an ephemeral port when Netty starts then it listens on loopback`() {
        val server = createServer(0).start(wait = false)
        try {
            val connector = runBlocking { server.engine.resolvedConnectors().single() }
            assertEquals("127.0.0.1", connector.host)
            assertTrue(connector.port > 0)
        } finally {
            server.stop()
        }
    }

    @Test
    fun `given a fresh server when an unregistered route is requested then it returns not found`() =
        testApplication {
            application { module() }
            assertEquals(HttpStatusCode.NotFound, client.get("/unregistered").status)
        }
}
