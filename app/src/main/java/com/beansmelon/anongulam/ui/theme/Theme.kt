package com.beansmelon.anongulam.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = Color(0xFFB83B24),
    onPrimary = Color.White,
    secondary = Color(0xFFE08E45),
    onSecondary = Color.White,
    background = Color(0xFFFFFBF7),
    surface = Color(0xFFFFFBF7),
)

@Composable
fun AnongUlamTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColors,
        content = content
    )
}
