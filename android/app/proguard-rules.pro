# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# App entry classes referenced by AndroidManifest.xml / React Native
-keep class com.kalpkiblesi.namaz.MainActivity { *; }
-keep class com.kalpkiblesi.namaz.MainApplication { *; }

# Keep Expo autolinked PackageList & Module subclasses (consumer rules handle expo-modules-core internals)
-keep class * implements expo.modules.core.interfaces.Package { *; }
-keep class * extends expo.modules.kotlin.modules.Module { *; }

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Adapty & Play Billing
-keep class com.adapty.** { *; }
-dontwarn com.adapty.**

# Google Mobile Ads
-keep class com.google.android.gms.ads.** { *; }
