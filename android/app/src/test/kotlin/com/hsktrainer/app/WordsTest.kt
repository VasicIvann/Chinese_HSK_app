package com.hsktrainer.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class WordsTest {
    private val words = Words.parse(File("src/main/assets/words.json").readText())

    @Test
    fun everyWordIsCompleteAndFits() {
        assertTrue(words.size > 500)
        assertEquals(words.size, words.map { it.hanzi }.toSet().size)
        for (word in words) {
            assertTrue(word.toString(), word.hanzi.length in 1..4 && word.pinyin.isNotBlank())
            for (language in listOf("en", "fr")) assertTrue(word.toString(), word.meaning(language).length in 2..24)
        }
    }

    @Test
    fun oneWordADayThenTheNextOnes() {
        val today = Words.ofDay(words, 20_817, 0)
        assertEquals(today, Words.ofDay(words, 20_817, 0))
        assertNotEquals(today, Words.ofDay(words, 20_817, 1))
        assertEquals(Words.ofDay(words, 20_818, 0), Words.ofDay(words, 20_817, 1))
        assertEquals(today, Words.ofDay(words, 20_817, words.size))
        // A phone whose clock is wrong must not break the widget.
        assertTrue(Words.ofDay(words, -5, 0) in words)
    }

    @Test
    fun onlyOurSiteOpensInTheApp() {
        assertTrue(Links.isOurs("https", "hsktrainer.com"))
        assertTrue(Links.isOurs("https", "www.hsktrainer.com"))
        assertTrue(Links.isOurs("HTTPS", "HSKTrainer.com"))
        assertFalse(Links.isOurs("http", "hsktrainer.com"))
        assertFalse(Links.isOurs("https", "hsktrainer.com.example.org"))
        assertFalse(Links.isOurs("https", null))
    }
}
