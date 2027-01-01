plugins {
    alias(libs.plugins.kotlin)
    alias(libs.plugins.kover)
    application
}

repositories {
    mavenCentral()
}

dependencyLocking {
    lockAllConfigurations()
}

kotlin {
    jvmToolchain(21)
    compilerOptions {
        allWarningsAsErrors.set(true)
    }
}

application {
    mainClass.set("bingo.ApplicationKt")
}

val lintClasspath = configurations.create("lintClasspath")

dependencies {
    implementation(libs.ktor.netty)
    runtimeOnly(libs.logback)
    testImplementation(libs.ktor.test)
    testImplementation(platform(libs.junit.bom))
    testImplementation(libs.junit.jupiter)
    testRuntimeOnly(libs.junit.launcher)
    add(lintClasspath.name, libs.ktlint)
}

tasks.test {
    useJUnitPlatform()
}

val lintKotlin =
    tasks.register<JavaExec>("lintKotlin") {
        group = "verification"
        classpath = lintClasspath
        mainClass.set("com.pinterest.ktlint.Main")
        args("src/**/*.kt", "*.gradle.kts")
    }

tasks.check {
    dependsOn(lintKotlin)
}
