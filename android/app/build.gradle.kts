import java.util.Properties
import java.io.FileInputStream

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Demo release signing (see README-KEYSTORE.md — demo keystore, not production).
val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("key.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(FileInputStream(keystorePropertiesFile))
}

android {
    namespace = "com.hamna.hamna_quran_academy"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_11.toString()
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.hamna.hamna_quran_academy"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("release") {
            keyAlias = keystoreProperties["keyAlias"] as String?
            keyPassword = keystoreProperties["keyPassword"] as String?
            storeFile = keystoreProperties["storeFile"]?.let { file(it as String) }
            storePassword = keystoreProperties["storePassword"] as String?
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
        }
    }
}

flutter {
    source = "../.."
}

// Launcher icon: the real HAMNA logo. The PNGs are binary and cannot be
// stored in the GitHub repo (CI generates navy placeholders), so the logo
// travels as base64 text (hamna-icon-*.png.b64, same pattern as the Gradle
// wrapper jar) and is restored here before resources are merged — this
// overwrites any placeholder icon generated earlier in the CI run.
// Written at configuration time (not a task): a task writing into
// src/main/res breaks Gradle implicit-dependency validation for the
// other resource tasks.
run {
    val dirs = listOf("mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi")
    for (dir in dirs) {
        val b64File = file("hamna-icon-${dir}.png.b64")
        if (b64File.exists()) {
            val bytes =
                java.util.Base64.getMimeDecoder().decode(b64File.readText())
            val outDir = file("src/main/res/mipmap-${dir}")
            outDir.mkdirs()
            java.io.File(outDir, "ic_launcher.png").writeBytes(bytes)
            if (dir == "xxxhdpi") {
                java.io.File(outDir, "launch_image.png").writeBytes(bytes)
            }
        }
    }
}
