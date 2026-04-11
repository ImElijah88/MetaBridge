# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/google/home/android-sdk/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.

# For more details, see
#   http://developer.android.com/guide/developing/tools-proguard.html

# Add any project specific keep rules here:

# Keep the NativeBridge class and its JavascriptInterface methods
-keepclassmembers class com.example.nativewrapper.bridge.NativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep Kotlin Serialization models
-keepattributes *Annotation*, EnclosingMethod, Signature
-keepclassmembers class **@kotlinx.serialization.Serializable {
    *** Companion;
}
-keepclassmembers class **@kotlinx.serialization.Serializable {
    *** $serializer;
}
