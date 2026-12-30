package com.hsktrainer.app

object Links {
    private const val HOST = "hsktrainer.com"
    const val HOME = "https://$HOST/comprehension?utm_source=android-app"
    const val WIDGET = "https://$HOST/comprehension?utm_source=android-widget"

    fun isOurs(scheme: String?, host: String?): Boolean =
        scheme.equals("https", ignoreCase = true) && host.equals(HOST, ignoreCase = true)
}
