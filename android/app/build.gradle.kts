plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// With "www": hsktrainer.com only redirects there, and Chrome checks the address that answers.
val site = "www.hsktrainer.com"
// Signing key of the releases: given by the build (.github/workflows/android.yml), never in the repository.
val keystore = providers.environmentVariable("ANDROID_KEYSTORE_FILE").orNull

android {
    namespace = "com.hsktrainer.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.hsktrainer.app"
        minSdk = 24
        targetSdk = 36
        // Google Play wants a higher number each time: the number of the build.
        versionCode = providers.environmentVariable("ANDROID_VERSION_CODE").orNull?.toInt() ?: 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        manifestPlaceholders["site"] = site
        // The site must name this app too: frontend/public/.well-known/assetlinks.json.
        resValue(
            "string",
            "asset_statements",
            """[{ "relation": ["delegate_permission/common.handle_all_urls"], "target": { "namespace": "web", "site": "https://$site" } }]""".replace("\"", "\\\""),
        )
    }

    signingConfigs {
        if (keystore != null) {
            create("release") {
                storeFile = file(keystore)
                storeType = "pkcs12"
                storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias = "hsktrainer"
                keyPassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        debug {
            // Installs next to the real one.
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-test"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = true
        // New versions of the libraries come through Dependabot, not as errors of the build.
        disable += setOf("GradleDependency", "AndroidGradlePluginVersion", "NewerVersionAvailable", "OldTargetApi")
    }
}

kotlin {
    jvmToolchain(17)
}

dependencies {
    // Shows the site full screen in the phone's browser engine, with its notifications.
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.7.4")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
}
