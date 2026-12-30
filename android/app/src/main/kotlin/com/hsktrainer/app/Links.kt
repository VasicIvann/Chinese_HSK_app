package com.hsktrainer.app

object Links {
    private const val HOST = "www.hsktrainer.com"
    private const val SHORT = "hsktrainer.com"
    const val WIDGET = "https://$HOST/comprehension?utm_source=android-widget"

    fun isOurs(scheme: String?, host: String?): Boolean =
        scheme.equals("https", ignoreCase = true) && (host.equals(HOST, ignoreCase = true) || host.equals(SHORT, ignoreCase = true))
}
