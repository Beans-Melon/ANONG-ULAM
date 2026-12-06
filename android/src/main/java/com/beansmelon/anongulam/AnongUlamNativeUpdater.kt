package com.beansmelon.anongulam

import android.content.Context
import android.content.Intent
import android.util.Base64
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import java.io.File
import java.security.MessageDigest

/**
 * Native Android WebView bridge for zero-redirection in-app APK updates.
 * Exposed to docs/updater.js as `window.AnongUlamNativeUpdater`.
 */
class AnongUlamNativeUpdater(private val context: Context) {

    @JavascriptInterface
    fun installApkBase64(fileName: String, base64Payload: String, expectedSha256: String?): Boolean {
        val safeName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_")
        val updateDir = File(context.cacheDir, "app-update").apply { mkdirs() }
        val apkFile = File(updateDir, safeName)

        val bytes = Base64.decode(base64Payload, Base64.DEFAULT)

        if (!expectedSha256.isNullOrBlank()) {
            val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
            val actualHex = digest.joinToString("") { "%02x".format(it) }
            if (!actualHex.equals(expectedSha256.trim(), ignoreCase = true)) {
                return false
            }
        }

        apkFile.writeBytes(bytes)

        val apkUri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            apkFile
        )

        val installIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(apkUri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(installIntent)
        return true
    }
}
