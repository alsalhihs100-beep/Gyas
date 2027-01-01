# [جرّب AI 16.1 · غرفة التجربة](v16-fit/README.md)

تحديث الواجهة البنفسجية مع فصل الملابس محليًا. ملفات 23 باقية في مجلد مستقل.

# [جرّب AI 23.0](v23/README.md)

الكود المدمج وتعليمات البناء في مجلد v23. ملفات الإصدار السابق محفوظة في الجذر.

# جرّب AI 5.4

المس نقطة على المانيكان لمشاهدة مسار القياس. اكتب القيمة بالسنتيمتر في الزاوية واضغط علامة الصح لحفظها محليًا.
زر 360° للدوران التلقائي، والوزن بالكيلوغرام للحفظ فقط. علامة × تلغي التعديل.

The two featureless mannequins derive from CC0 MakeHuman hm08 [base](https://github.com/makehumancommunity/mpfb2/blob/master/src/mpfb/data/3dobjs/base.obj) and [adult targets](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails). The sculpted models use separate proportions, lofted heads and baked occlusion. WebGL 2 and the CPU fallback share geometry and projection. tape.js derives a path from cross sections of the posed mesh. 

Run node check.js for legacy profile migration, both models, gesture editing, undo, Arabic digit entry and all fourteen measurement changes. EXPORT=1 node check.js additionally exports geometry, guide SVG and camera settings to /tmp for offline renderer tests.

Build with Python 3 and cryptography. Keep the original signing.p12 private and set JARREB_PASSWORD before running python build.py. Place JarrebAI-5.3.apk beside the current build and run python verify.py. Keep the package ID and signing certificate, increasing versionCode for future updates.
