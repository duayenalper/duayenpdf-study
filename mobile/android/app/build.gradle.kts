plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.duayenalper.study"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.duayenalper.study"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    val studyKeystore = providers.environmentVariable("STUDY_ANDROID_KEYSTORE")
    if (studyKeystore.isPresent) {
        signingConfigs.create("studyRelease") {
            storeFile = file(studyKeystore.get())
            storePassword = providers.environmentVariable("STUDY_ANDROID_STORE_PASSWORD").get()
            keyAlias = providers.environmentVariable("STUDY_ANDROID_KEY_ALIAS").get()
            keyPassword = providers.environmentVariable("STUDY_ANDROID_KEY_PASSWORD").get()
        }
        buildTypes.getByName("release").signingConfig = signingConfigs.getByName("studyRelease")
    }

}

flutter {
    source = "../.."
}
