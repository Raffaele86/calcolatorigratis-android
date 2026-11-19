# L'interfaccia JS e' chiamata per nome dalla pagina: non rinominarla.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
