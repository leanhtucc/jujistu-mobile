package com.jujistu.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
    createEventNewsChannel()
  }

  /** Kênh của thông báo đẩy; id phải trùng `messaging_android_notification_channel_id` trong firebase.json. */
  private fun createEventNewsChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel =
      NotificationChannel(
        "event_news",
        getString(R.string.event_news_channel_name),
        NotificationManager.IMPORTANCE_HIGH,
      )
    channel.description = getString(R.string.event_news_channel_description)
    getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
  }
}
