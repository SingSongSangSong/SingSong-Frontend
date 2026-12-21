# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# react-native-config는 BuildConfig 필드를 리플렉션으로 읽는다(지우거나 이름을 바꾸면 .env 값이 전부 빈다)
-keep class com.singsongsangsong_frontend.BuildConfig { *; }

# Fresco는 GIF 디코더를 리플렉션으로 만든다(없으면 AI 추천 로딩 GIF가 안 움직임)
-keep class com.facebook.animated.gif.** { *; }

# react-native-device-info가 InstallReferrerClient.newBuilder를 리플렉션으로 찾는다
-keep class com.android.installreferrer.api.** { *; }
