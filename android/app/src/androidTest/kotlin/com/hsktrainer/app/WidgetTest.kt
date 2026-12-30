package com.hsktrainer.app

import android.content.Context
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.util.Locale

/** On a phone or an emulator: the widget as the home screen draws it, and what the app declares. */
@RunWith(AndroidJUnit4::class)
class WidgetTest {
    private val context: Context = InstrumentationRegistry.getInstrumentation().targetContext

    private fun themed(night: Boolean): Context {
        val config = Configuration(context.resources.configuration)
        val mode = if (night) Configuration.UI_MODE_NIGHT_YES else Configuration.UI_MODE_NIGHT_NO
        config.uiMode = (config.uiMode and Configuration.UI_MODE_NIGHT_MASK.inv()) or mode
        return context.createConfigurationContext(config)
    }

    private fun draw(name: String, night: Boolean, word: Word, widthDp: Int, heightDp: Int): View {
        lateinit var view: View
        InstrumentationRegistry.getInstrumentation().runOnMainSync {
            val density = context.resources.displayMetrics.density
            val width = (widthDp * density).toInt()
            val height = (heightDp * density).toInt()
            val parent = FrameLayout(themed(night))
            view = WordWidget().views(themed(night), listOf(word), 1).apply(themed(night), parent)
            val exactly = { size: Int -> View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY) }
            // Twice: the size of the character is adjusted after the first pass.
            repeat(2) {
                view.measure(exactly(width), exactly(height))
                view.layout(0, 0, width, height)
            }
            val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            view.draw(Canvas(bitmap))
            val folder = File(context.getExternalFilesDir(null), "widget").apply { mkdirs() }
            File(folder, "$name.png").outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
        return view
    }

    @Test
    fun drawsTheWordInEverySizeAndTheme() {
        val short = Word("雪", "xuě", "snow", "neige")
        val long = Word("服务员", "fúwùyuán", "waiter, server", "serveur, employé")
        for ((name, night, word, size) in listOf(
            Case("light", false, short, 160 to 160),
            Case("dark", true, short, 160 to 160),
            Case("wide", false, long, 300 to 110),
            Case("small", true, long, 130 to 100),
        )) {
            val view = draw(name, night, word, size.first, size.second)
            val hanzi = view.findViewById<TextView>(R.id.hanzi)
            assertEquals(word.hanzi, hanzi.text.toString())
            assertEquals("cut in $name", 0, hanzi.layout.getEllipsisCount(0))
            assertEquals(1, hanzi.lineCount)
            assertTrue("too small in $name", hanzi.textSize >= 20 * context.resources.displayMetrics.scaledDensity)
            // The arrow never covers the word.
            val arrow = view.findViewById<View>(R.id.next)
            val wordEnd = hanzi.left + (hanzi.width + hanzi.layout.getLineWidth(0)) / 2
            assertTrue("arrow over the word in $name", wordEnd <= arrow.left + arrow.paddingStart)
            val meaning = view.findViewById<TextView>(R.id.meaning).text.toString()
            assertEquals(word.meaning(Locale.getDefault().language), meaning)
        }
    }

    private data class Case(val name: String, val night: Boolean, val word: Word, val size: Pair<Int, Int>)

    @Test
    fun realWordsLoad() {
        val words = context.assets.open("words.json").bufferedReader().use { Words.parse(it.readText()) }
        assertNotNull(WordWidget().views(context, words, 7))
    }

    @Test
    fun asksOnlyForNotifications() {
        val info = context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_PERMISSIONS)
        val asked = info.requestedPermissions.orEmpty().filter { it.startsWith("android.permission.") }.sorted()
        assertEquals(listOf("android.permission.POST_NOTIFICATIONS"), asked)
    }
}
