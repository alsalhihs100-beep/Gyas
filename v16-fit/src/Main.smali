.class public Lsa/gyas/jarrebai/stable/Main;
.super Landroid/app/Activity;
.field public pending:Landroid/webkit/ValueCallback;

.method public constructor <init>()V
 .locals 0
 invoke-direct {p0}, Landroid/app/Activity;-><init>()V
 return-void
.end method

.method protected onCreate(Landroid/os/Bundle;)V
 .locals 3
 invoke-super {p0,p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V
 new-instance v0, Landroid/webkit/WebView;
 invoke-direct {v0,p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V
 invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;
 move-result-object v1
 const/4 v2, 0x1
 invoke-virtual {v1,v2}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V
 invoke-virtual {v1,v2}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V
 new-instance v1, Lapp/Picker;
 invoke-direct {v1,p0}, Lapp/Picker;-><init>(Lsa/gyas/jarrebai/stable/Main;)V
 invoke-virtual {v0,v1}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V
 invoke-virtual {p0,v0}, Landroid/app/Activity;->setContentView(Landroid/view/View;)V
 const-string v1, "file:///android_asset/index.html"
 invoke-virtual {v0,v1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V
 return-void
.end method

.method protected onActivityResult(IILandroid/content/Intent;)V
 .locals 3
 invoke-super {p0,p1,p2,p3}, Landroid/app/Activity;->onActivityResult(IILandroid/content/Intent;)V
 const/16 v0, 0x29
 if-ne p1,v0,:done
 iget-object v1,p0,Lsa/gyas/jarrebai/stable/Main;->pending:Landroid/webkit/ValueCallback;
 if-eqz v1,:done
 const/4 v0,0x0
 iput-object v0,p0,Lsa/gyas/jarrebai/stable/Main;->pending:Landroid/webkit/ValueCallback;
 invoke-static {p2,p3}, Landroid/webkit/WebChromeClient$FileChooserParams;->parseResult(ILandroid/content/Intent;)[Landroid/net/Uri;
 move-result-object v0
 if-eqz v0,:send
 array-length v2,v0
 const/4 p1,0x1
 if-ne v2,p1,:reject
 const/4 v2,0x0
 aget-object v2,v0,v2
 if-eqz v2,:reject
 invoke-virtual {v2},Landroid/net/Uri;->getScheme()Ljava/lang/String;
 move-result-object v2
 const-string p1,"content"
 invoke-virtual {p1,v2},Ljava/lang/String;->equals(Ljava/lang/Object;)Z
 move-result v2
 if-nez v2,:send
 :reject
 const/4 v0,0x0
 :send
 invoke-interface {v1,v0},Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V
 :done
 return-void
.end method
