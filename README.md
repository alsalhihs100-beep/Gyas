# جرّب AI 4.0

اختر النموذج ثم القياس. تقترب الكاميرا من المنطقة، ثم يظهر مسار الشريط، ثم حقل الإدخال الجانبي. زر «كامل» يعيد عرض الجسم. المقاسات بالسنتيمتر والمعاينة تقديرية. يحفظ زر «حفظ» الاسم والقياسات على الجهاز.

The two featureless mannequins derive from CC0 MakeHuman hm08 [base](https://github.com/makehumancommunity/mpfb2/blob/master/src/mpfb/data/3dobjs/base.obj) and [adult targets](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails). The sculpted models use separate proportions, lofted heads and baked occlusion. WebGL 2 and the CPU fallback share geometry and projection. tape.js derives a path from cross sections of the posed mesh. The tick marks are visual guides.

Run node check.js for legacy profile migration, both models, timing, switching mid-animation, Arabic digit entry and all fourteen measurement changes. EXPORT=1 node check.js additionally exports geometry, guide SVG and camera settings to /tmp for offline renderer tests.

Build with Python 3 and cryptography. Keep the original signing.p12 private and set JARREB_PASSWORD before running python build.py. Place JarrebAI-3.0.apk beside the current build and run python verify.py. Keep the package ID and signing certificate, increasing versionCode for future updates.
