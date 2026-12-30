package com.hsktrainer.app

import android.net.Uri
import com.google.androidbrowserhelper.trusted.LauncherActivity

/**
 * Opens the site full screen, in the browser engine of the phone (a Trusted Web Activity): the app
 * is always the current version of the site, with its account, microphone, sounds and notifications.
 */
class MainActivity : LauncherActivity() {

    /** Links, shortcuts and the widget may choose the page, never another site. */
    override fun getLaunchingUrl(): Uri {
        val url = super.getLaunchingUrl()
        return if (Links.isOurs(url.scheme, url.host)) url else Uri.parse(Links.HOME)
    }
}
