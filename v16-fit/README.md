# جرّب AI 16.1

إضافة لنسخة 16 البنفسجية. يفتح زر غرفة التجربة منتقي الصور في أندرويد. يعمل فصل الملابس محليًا باستخدام MediaPipe Selfie Multiclass 256×256، ثم تُسقط خامة منطقة الملابس الأكبر على منظر أمامي ثابت. السحب يحرك المعاينة والتقريب بإصبعين يغيّر حجمها. المس الفستان بعد «تم» لإعادة فتح أدواته. لا تُحفظ الصورة ولا تحتاج العملية لاتصال بالإنترنت.

أفضل مدخل صورة أمامية لفستان طويل ترتديه عارضة دون حقيبة وبخلفية بسيطة. قد يخطئ النموذج في فصل الريش أو الشعر أو الأكمام. يستكمل البرنامج المناطق المحجوبة تقديريًا. ليست محاكاة قماش ولا قياسًا للخياطة.

## Build

This is a patch kit. Set BASE_APK to the original signed JarrebAI-16.0.apk matching pins. Private inputs and generated assets stay outside Git. Run from this directory on Linux with Python 3, cryptography and Java:

1. Run `python prepare.py` to fetch hash-verified dependencies, assemble the Android picker with smali and bundle local assets. The MediaPipe loader is adapted for local classic scripts in the WebView.
2. Provide JARREB_KEY and JARREB_PASSWORD privately, then run `python build.py` and `python verify.py JarrebAI-16.1.apk`. The original certificate is required for upgrades.
3. Optionally install Playwright, set CHROMIUM and TEST_DRESS to local paths and run `python test.py`. Browser tests inject the selected image and do not exercise the Android system picker.

[Google MediaPipe](https://github.com/google-ai-edge/mediapipe) Tasks Vision and Selfie Multiclass model. See THIRD_PARTY for the Apache 2.0 license.
