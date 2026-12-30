package com.hsktrainer.app

import org.json.JSONArray

data class Word(val hanzi: String, val pinyin: String, val english: String, val french: String) {
    fun meaning(language: String): String = if (language == "fr") french else english
}

/** The words of the widget: assets/words.json, written by android/tools/words.py. */
object Words {
    fun parse(json: String): List<Word> {
        val rows = JSONArray(json)
        return List(rows.length()) { i ->
            val row = rows.getJSONArray(i)
            Word(row.getString(0), row.getString(1), row.getString(2), row.getString(3))
        }
    }

    /** One word a day, the same all day; [skipped] is how many times "next" was touched. */
    fun ofDay(words: List<Word>, day: Long, skipped: Int): Word =
        words[Math.floorMod(day + skipped, words.size.toLong()).toInt()]
}
