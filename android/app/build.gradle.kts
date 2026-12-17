import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.chaquo.python")
}

android {
    namespace = "com.scamshield.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.scamshield.app"
        minSdk = 24          // Chaquopy needs Android 7.0+
        targetSdk = 35
        versionCode = 5
        versionName = "1.4"

        // 64-bit phones + the 64-bit emulator. Add "armeabi-v7a" for very old 32-bit phones
        // (makes the APK bigger).
        ndk {
            abiFilters += listOf("arm64-v8a", "x86_64")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Signed with the debug key so the release APK installs straight away when shared.
            // Use your own keystore before publishing on the Play Store.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

// ---------------------------------------------------------------------------
// Python code: the website's own `app/` package (Flask app, detectors, templates,
// static files) is copied in at build time, so there is only one copy of it to
// maintain. Anything you change in ../../app is picked up on the next build.
// ---------------------------------------------------------------------------
val syncScamShieldPython by tasks.registering(Sync::class) {
    from(rootProject.file("../app")) {
        exclude("**/__pycache__/**", "README.md")
    }
    into(layout.buildDirectory.dir("generated/scamshield-python/app"))
}

tasks.named("preBuild") {
    dependsOn(syncScamShieldPython)
}
// Chaquopy's merge step reads the copied folder, so Gradle needs the ordering spelled out.
tasks.matching { it.name.startsWith("merge") && it.name.endsWith("PythonSources") }.configureEach {
    dependsOn(syncScamShieldPython)
}

fun localProperty(key: String): String? {
    val file = rootProject.file("local.properties")
    if (!file.exists()) return null
    val props = Properties()
    file.inputStream().use { props.load(it) }
    return props.getProperty(key)?.trim()?.takeIf { it.isNotEmpty() }
}

chaquopy {
    defaultConfig {
        // Needs a matching Python on the build machine: Python 3.11, found as `py -3.11`.
        // If yours isn't registered with `py`, put its path in android/local.properties:
        //   python.build=C:/path/to/python.exe
        version = "3.11"
        localProperty("python.build")?.let { buildPython(it) }

        pip {
            // androguard's full dependency list includes desktop-only tools (ipython, networkx,
            // pydot, dataset, frida...) that can't run on a phone. ScamShield only uses its APK
            // parser, so dependency resolution is off and every package needed is listed here.
            options("--no-deps")

            // Flask and its dependencies
            install("flask==3.1.3")
            install("werkzeug==3.1.9")
            install("jinja2==3.1.6")
            install("itsdangerous==2.2.0")
            install("click==8.5.0")
            install("blinker==1.9.0")
            install("markupsafe")     // native: prebuilt by Chaquopy

            // androguard's APK parser and what it imports
            install("androguard==4.1.4")
            install("apkInspector==1.3.7")
            install("asn1crypto==1.5.1")
            install("loguru==0.8.0")
            install("colorama==0.4.6")
            install("cryptography")   // native: prebuilt by Chaquopy
            install("cffi")           // native: needed by cryptography
            install("pycparser")
            install("lxml")           // native: prebuilt by Chaquopy

            // Native libraries the packages above load at runtime. Chaquopy ships them as
            // separate packages; with --no-deps they must be listed or the app fails with
            // "libxslt.so not found" and similar errors.
            install("chaquopy-libffi")    // for cffi
            install("chaquopy-libxml2")   // for lxml
            install("chaquopy-libxslt")   // for lxml
        }

        // Flask reads templates/ and static/ from disk, so unpack these packages on first launch.
        extractPackages("app", "mobile_ui")
    }

    sourceSets {
        getByName("main") {
            srcDir("build/generated/scamshield-python")
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-splashscreen:1.0.1")
}
