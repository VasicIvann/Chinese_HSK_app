package com.hsktrainer.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import java.util.Locale
import java.util.TimeZone

/** Word of the day on the home screen. Works without a connection and without an account. */
class WordWidget : AppWidgetProvider() {

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val words = context.assets.open("words.json").bufferedReader().use { Words.parse(it.readText()) }
        for (id in ids) manager.updateAppWidget(id, views(context, words, id))
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action != ACTION_NEXT) return
        val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) return
        val store = store(context)
        store.edit().putInt("skip.$id", store.getInt("skip.$id", 0) + 1).apply()
        onUpdate(context, AppWidgetManager.getInstance(context), intArrayOf(id))
    }

    override fun onDeleted(context: Context, ids: IntArray) {
        val edit = store(context).edit()
        ids.forEach { edit.remove("skip.$it") }
        edit.apply()
    }

    internal fun views(context: Context, words: List<Word>, id: Int): RemoteViews {
        val now = System.currentTimeMillis()
        val day = Math.floorDiv(now + TimeZone.getDefault().getOffset(now), MILLIS_PER_DAY)
        val word = Words.ofDay(words, day, store(context).getInt("skip.$id", 0))
        val meaning = word.meaning(Locale.getDefault().language)
        return RemoteViews(context.packageName, R.layout.word_widget).apply {
            setTextViewText(R.id.hanzi, word.hanzi)
            setTextViewText(R.id.pinyin, word.pinyin)
            setTextViewText(R.id.meaning, meaning)
            setContentDescription(R.id.card, context.getString(R.string.widget_word, word.hanzi, word.pinyin, meaning))
            setOnClickPendingIntent(R.id.card, open(context))
            setOnClickPendingIntent(R.id.next, next(context, id))
        }
    }

    private fun open(context: Context): PendingIntent = PendingIntent.getActivity(
        context,
        0,
        Intent(Intent.ACTION_VIEW, Uri.parse(Links.WIDGET), context, MainActivity::class.java),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun next(context: Context, id: Int): PendingIntent = PendingIntent.getBroadcast(
        context,
        id,
        Intent(context, WordWidget::class.java).setAction(ACTION_NEXT).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun store(context: Context) = context.getSharedPreferences("widget", Context.MODE_PRIVATE)

    private companion object {
        const val ACTION_NEXT = "com.hsktrainer.app.NEXT_WORD"
        const val MILLIS_PER_DAY = 86_400_000L
    }
}
