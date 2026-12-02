package com.beansmelon.anongulam

import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class UlamCatalogTest {
    @Test
    fun pickRandom_returnsItemFromCatalog() {
        val picked = UlamCatalog.pickRandom()
        assertTrue(UlamCatalog.items.contains(picked))
    }

    @Test
    fun pickRandom_excludesCurrentItemWhenRequested() {
        val current = UlamCatalog.items.first()
        val next = UlamCatalog.pickRandom(exclude = current)
        assertNotEquals(current, next)
    }
}
