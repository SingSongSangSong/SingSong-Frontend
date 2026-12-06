package com.singsongsangsong_frontend

import androidx.appcompat.app.AppCompatDelegate
import androidx.core.view.WindowCompat
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

// 내비게이션 바 버튼 색을 앱 화면 모드에 맞춘다. 그냥 두면 폰의 다크 설정을 따라 앱과 어긋난다
class SystemBarsModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "SystemBars"

  @ReactMethod
  fun setNavigationBarLight(light: Boolean) {
    val activity = reactApplicationContext.currentActivity ?: return
    activity.runOnUiThread {
      // Modal 창은 RN이 밤 모드 설정을 보고 바 색을 정하므로 앱 모드를 밤 모드로도 알린다(uiMode는 configChanges라 다시 만들지 않는다)
      AppCompatDelegate.setDefaultNightMode(
        if (light) AppCompatDelegate.MODE_NIGHT_NO else AppCompatDelegate.MODE_NIGHT_YES,
      )
      WindowCompat.getInsetsController(activity.window, activity.window.decorView)
        .isAppearanceLightNavigationBars = light
    }
  }
}

class SystemBarsPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext) = listOf(SystemBarsModule(context))

  override fun createViewManagers(context: ReactApplicationContext) = emptyList<ViewManager<*, *>>()
}
