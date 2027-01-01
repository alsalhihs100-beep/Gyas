.class public Lapp/Picker;
.super Landroid/webkit/WebChromeClient;
.field private owner:Lsa/gyas/jarrebai/stable/Main;

.method public constructor <init>(Lsa/gyas/jarrebai/stable/Main;)V
 .locals 0
 invoke-direct {p0},Landroid/webkit/WebChromeClient;-><init>()V
 iput-object p1,p0,Lapp/Picker;->owner:Lsa/gyas/jarrebai/stable/Main;
 return-void
.end method

.method public onShowFileChooser(Landroid/webkit/WebView;Landroid/webkit/ValueCallback;Landroid/webkit/WebChromeClient$FileChooserParams;)Z
 .locals 3
 iget-object v0,p0,Lapp/Picker;->owner:Lsa/gyas/jarrebai/stable/Main;
 iget-object v1,v0,Lsa/gyas/jarrebai/stable/Main;->pending:Landroid/webkit/ValueCallback;
 if-nez v1,:fail
 :begin
 new-instance v1,Landroid/content/Intent;
 const-string v2,"android.intent.action.OPEN_DOCUMENT"
 invoke-direct {v1,v2},Landroid/content/Intent;-><init>(Ljava/lang/String;)V
 const-string v2,"android.intent.category.OPENABLE"
 invoke-virtual {v1,v2},Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;
 const-string v2,"image/*"
 invoke-virtual {v1,v2},Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;
 const/16 v2,0x29
 invoke-virtual {v0,v1,v2},Landroid/app/Activity;->startActivityForResult(Landroid/content/Intent;I)V
 :end
 .catch Landroid/content/ActivityNotFoundException; {:begin .. :end} :fail
 iput-object p2,v0,Lsa/gyas/jarrebai/stable/Main;->pending:Landroid/webkit/ValueCallback;
 const/4 v0,0x1
 return v0
 :fail
 const/4 v0,0x0
 return v0
.end method
