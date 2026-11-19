plugins {
    id("com.android.application")
}

android {
    namespace = "com.calcolatorigratis.rivalutazioneistat"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.calcolatorigratis.rivalutazioneistat"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    // Niente blocco "dependency metadata" cifrato con la chiave di Google nell'APK/AAB
    // (lo chiede F-Droid: e' un blob opaco, e l'app comunque non ha dipendenze).
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }
}
