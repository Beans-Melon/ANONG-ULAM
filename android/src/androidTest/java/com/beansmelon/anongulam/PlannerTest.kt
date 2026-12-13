package com.beansmelon.anongulam

import android.view.ViewGroup
import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import org.junit.Test
import org.junit.Assert.assertEquals

class PlannerTest {
    @Test fun catalogueAndCurrency() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            fun evaluate(script: String): String? {
                val result = LinkedBlockingQueue<String>()
                scenario.onActivity {
                    val web = it.findViewById<ViewGroup>(android.R.id.content).getChildAt(0) as WebView
                    web.evaluateJavascript(script) { value -> result.offer(value) }
                }
                return result.poll(3, TimeUnit.SECONDS)
            }
            fun awaitTrue(expression: String) {
                repeat(100) {
                    if (evaluate(expression) == "true") return
                    Thread.sleep(200)
                }
                assertEquals("true", evaluate(expression))
            }
            awaitTrue("document.querySelectorAll('article.card').length > 0")
            evaluate("var market=document.querySelector('.country select');market.value='PH';market.dispatchEvent(new Event('change',{bubbles:true}))")
            awaitTrue("JSON.parse(localStorage.getItem('anong-ulam-v1')).country==='PH'")
            evaluate("location.reload()")
            awaitTrue("document.querySelector('.country select')?.value==='PH' && document.body.innerText.includes('300 dishes')")
        }
    }
}
