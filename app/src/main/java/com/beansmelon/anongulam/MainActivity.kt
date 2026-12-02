package com.beansmelon.anongulam

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.beansmelon.anongulam.ui.theme.AnongUlamTheme

data class Ulam(
    val name: String,
    val category: String
)

object UlamCatalog {
    val items = listOf(
        Ulam("Chicken Adobo", "Braised"),
        Ulam("Pork Sinigang", "Soup"),
        Ulam("Kare-Kare", "Stew"),
        Ulam("Chicken Tinola", "Soup"),
        Ulam("Bicol Express", "Spicy"),
        Ulam("Sizzling Sisig", "Savory")
    )

    fun pickRandom(exclude: Ulam? = null): Ulam {
        val candidates = if (exclude != null && items.size > 1) {
            items.filter { it != exclude }
        } else {
            items
        }
        return candidates.random()
    }
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            AnongUlamTheme {
                Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
                    AnongUlamScreen(modifier = Modifier.padding(innerPadding))
                }
            }
        }
    }
}

@Composable
fun AnongUlamScreen(modifier: Modifier = Modifier) {
    var selectedUlam by remember { mutableStateOf(UlamCatalog.items.first()) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = "Anong Ulam?",
            style = MaterialTheme.typography.headlineLarge
        )
        Spacer(modifier = Modifier.height(24.dp))
        Card {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = selectedUlam.name,
                    style = MaterialTheme.typography.headlineSmall
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = selectedUlam.category,
                    style = MaterialTheme.typography.bodyMedium
                )
            }
        }
        Spacer(modifier = Modifier.height(24.dp))
        Button(onClick = { selectedUlam = UlamCatalog.pickRandom(exclude = selectedUlam) }) {
            Text("Pick Another Ulam")
        }
    }
}
